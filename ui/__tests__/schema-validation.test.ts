import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { validateArtifacts, ArtifactValidationError } from '../lib/validate'

describe('Schema Validation', () => {
  it('should validate seeded dataset artifacts', () => {
    const seedDir = join(process.cwd(), 'seed', 'v1')
    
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

    const artifacts: Record<string, unknown> = {}
    
    // Load all JSON files
    for (const artifactName of artifactFiles) {
      const filePath = join(seedDir, `${artifactName}.json`)
      const fileContent = readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(fileContent)
      artifacts[artifactName] = parsed
    }

    // Validate all artifacts
    expect(() => {
      validateArtifacts(artifacts)
    }).not.toThrow()

    const validated = validateArtifacts(artifacts)
    
    // Verify all artifacts are present
    expect(validated.build_manifest).toBeDefined()
    expect(validated.sources).toBeDefined()
    expect(validated.methods).toBeDefined()
    expect(validated.disorders).toBeDefined()
    expect(validated.factors).toBeDefined()
    expect(validated.loadings).toBeDefined()
    expect(validated.rg).toBeDefined()
    expect(validated.coords).toBeDefined()
    expect(validated.loci).toBeDefined()
  })

  it('should reject invalid artifact structure', () => {
    const invalidArtifacts = {
      build_manifest: {
        version: '1.0.0',
        // Missing required fields
      },
      sources: { sources: [] },
      methods: { methods: [] },
      disorders: { disorders: [] },
      factors: { factors: [] },
      loadings: { loadings: [] },
      rg: { correlations: [] },
      coords: { coordinates: [] },
      loci: { loci: [] },
    }

    expect(() => {
      validateArtifacts(invalidArtifacts)
    }).toThrow(ArtifactValidationError)
  })

  it('should reject artifacts with wrong types', () => {
    const invalidArtifacts = {
      build_manifest: {
        version: '1.0.0',
        buildDate: '2024-01-01T00:00:00Z',
        pipelineVersion: '1.0.0',
        artifacts: [],
      },
      sources: { sources: [] },
      methods: { methods: [] },
      disorders: { disorders: [] },
      factors: { factors: [] },
      loadings: {
        loadings: [
          {
            disorderId: 'disorder1',
            factorId: 'factor1',
            loading: '0.5', // Should be number, not string
          },
        ],
      },
      rg: { correlations: [] },
      coords: { coordinates: [] },
      loci: { loci: [] },
    }

    expect(() => {
      validateArtifacts(invalidArtifacts)
    }).toThrow(ArtifactValidationError)
  })
})

