import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'
import { join } from 'path'
import { validateArtifacts, ArtifactValidationError } from '../lib/validate'

const prisma = new PrismaClient()

/**
 * Seed script that loads JSON artifacts from ui/seed/v1/ into the database
 * Validates all artifacts using Zod schemas before saving
 */
async function main() {
  console.log('Starting seed...\n')

  const seedDir = join(process.cwd(), 'seed', 'v1')
  
  // Required artifact files (without .json extension)
  const artifactFiles = [
    'build_manifest',
    'sources',
    'methods',
    'disorders',
    'factors',
    'loadings',
    'rg',
    'coords',
    'loci',
  ] as const

  // Load and parse all JSON files
  const artifacts: Record<string, unknown> = {}
  
  for (const artifactName of artifactFiles) {
    const filePath = join(seedDir, `${artifactName}.json`)
    
    try {
      console.log(`Loading ${artifactName}.json...`)
      const fileContent = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(fileContent)
      artifacts[artifactName] = parsed
      console.log(`  ✓ Loaded ${artifactName}.json`)
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(
          `Failed to parse JSON file ${filePath}: ${error.message}\n` +
          `This indicates malformed JSON. Please check the file format.`
        )
      }
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(
          `Missing required seed file: ${filePath}\n` +
          `Please ensure all artifact files exist in ${seedDir}/`
        )
      }
      throw error
    }
  }

  // Validate all artifacts using Zod schemas
  console.log('\nValidating artifacts...')
  try {
    const validated = validateArtifacts(artifacts)
    console.log('  ✓ All artifacts passed validation\n')
  } catch (error) {
    if (error instanceof ArtifactValidationError) {
      console.error('\n✗ Validation failed:')
      console.error(error.message)
      throw new Error(
        `Artifact validation failed for ${error.artifactName}.\n` +
        `Please fix the validation errors before seeding.`
      )
    }
    throw error
  }

  // Deactivate all existing versions
  console.log('Deactivating existing versions...')
  await prisma.datasetVersion.updateMany({
    where: { isActive: true },
    data: { isActive: false },
  })
  console.log('  ✓ Deactivated existing versions\n')

  // Create new version with validated artifacts
  // Serialize JSON objects to strings for storage
  const buildManifest = artifacts.build_manifest as { version?: string }
  const label = buildManifest.version || `v1-${new Date().toISOString().split('T')[0]}`

  console.log(`Creating dataset version: ${label}`)
  const version = await prisma.datasetVersion.create({
    data: {
      label,
      isActive: true,
      buildManifest: JSON.stringify(artifacts.build_manifest),
      sources: JSON.stringify(artifacts.sources),
      methods: JSON.stringify(artifacts.methods),
      disorders: JSON.stringify(artifacts.disorders),
      factors: JSON.stringify(artifacts.factors),
      loadings: JSON.stringify(artifacts.loadings),
      rg: JSON.stringify(artifacts.rg),
      coords: JSON.stringify(artifacts.coords),
      loci: JSON.stringify(artifacts.loci),
    },
  })

  console.log(`  ✓ Created dataset version with ID: ${version.id}`)
  console.log(`  ✓ Marked as active\n`)
  console.log('Seed completed successfully!')
}

main()
  .catch((e) => {
    console.error('Seed failed:')
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

