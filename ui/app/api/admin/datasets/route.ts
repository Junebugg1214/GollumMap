import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { isAdmin } from '@/lib/admin'
import { prisma } from '@/lib/prisma'
import { validateArtifacts, ArtifactValidationError } from '@/lib/validate'
import { unzip } from 'unzipit'
import { logDatasetChange } from '@/lib/logging'

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024 // 10MB
const REQUIRED_ARTIFACTS = [
  'build_manifest.json',
  'sources.json',
  'methods.json',
  'disorders.json',
  'factors.json',
  'loadings.json',
  'rg.json',
  'coords.json',
  'loci.json',
] as const

/**
 * POST /api/admin/datasets
 * Upload and create a new dataset version from a ZIP file
 * Admin only
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth()
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check admin access
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const setActive = formData.get('setActive') === 'true'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Check file type
    if (file.type !== 'application/zip' && file.type !== 'application/x-zip-compressed') {
      return NextResponse.json(
        { error: 'Invalid file type. Only ZIP files are allowed.' },
        { status: 400 }
      )
    }

    // Check file size
    if (file.size > MAX_UPLOAD_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_UPLOAD_SIZE / 1024 / 1024}MB.` },
        { status: 400 }
      )
    }

    // Read file into buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Unzip file
    let entries
    try {
      entries = await unzip(buffer)
    } catch (error) {
      return NextResponse.json(
        { error: 'Failed to unzip file. Invalid ZIP format.' },
        { status: 400 }
      )
    }

    // Extract JSON files
    const artifacts: Record<string, unknown> = {}
    const foundFiles = new Set<string>()

    for (const [filename, entry] of Object.entries(entries)) {
      // Normalize filename (handle subdirectories)
      const normalizedName = filename.split('/').pop() || filename
      
      if (REQUIRED_ARTIFACTS.includes(normalizedName as any)) {
        foundFiles.add(normalizedName)
        try {
          // unzipit entries have a .text() method
          const text = await (entry as any).text()
          const parsed = JSON.parse(text)
          // Remove .json extension for artifact key
          const artifactKey = normalizedName.replace('.json', '')
          artifacts[artifactKey] = parsed
        } catch (error) {
          return NextResponse.json(
            { error: `Failed to parse ${normalizedName}: ${error instanceof Error ? error.message : 'Invalid JSON'}` },
            { status: 400 }
          )
        }
      }
    }

    // Check all required files are present
    const missingFiles = REQUIRED_ARTIFACTS.filter(f => !foundFiles.has(f))
    if (missingFiles.length > 0) {
      return NextResponse.json(
        { error: `Missing required files: ${missingFiles.join(', ')}` },
        { status: 400 }
      )
    }

    // Validate all artifacts using Zod schemas
    try {
      validateArtifacts(artifacts)
    } catch (error) {
      if (error instanceof ArtifactValidationError) {
        return NextResponse.json(
          {
            error: 'Validation failed',
            details: error.message,
            artifact: error.artifactName,
          },
          { status: 400 }
        )
      }
      throw error
    }

    // Generate label from build manifest
    const buildManifest = artifacts.build_manifest as { version?: string }
    const label = buildManifest.version || `v${new Date().toISOString().split('T')[0]}`

    // Deactivate existing versions if setting as active
    if (setActive) {
      await prisma.datasetVersion.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      })
    }

    // Create new dataset version
    const version = await prisma.datasetVersion.create({
      data: {
        label,
        isActive: setActive,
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

    // Log dataset upload
    const adminEmail = session.user?.email || 'unknown'
    logDatasetChange(adminEmail, 'upload', label, version.id)
    if (setActive) {
      logDatasetChange(adminEmail, 'activate', label, version.id)
    }

    return NextResponse.json({
      success: true,
      version: {
        id: version.id,
        label: version.label,
        isActive: version.isActive,
        createdAt: version.createdAt,
      },
    })
  } catch (error) {
    console.error('Dataset upload error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/admin/datasets
 * List all dataset versions
 * Admin only
 */
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth()
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check admin access
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    // Get all versions
    const versions = await prisma.datasetVersion.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        label: true,
        isActive: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ versions })
  } catch (error) {
    console.error('Error fetching dataset versions:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

