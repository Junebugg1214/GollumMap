import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { isAdmin } from '@/lib/admin'
import { prisma } from '@/lib/prisma'
import { logDatasetChange } from '@/lib/logging'

/**
 * PATCH /api/admin/datasets/[id]
 * Update dataset version (e.g., set as active)
 * Admin only
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const body = await request.json()
    const { isActive } = body

    // If setting as active, deactivate all others first
    if (isActive === true) {
      await prisma.datasetVersion.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      })
    }

    // Get version info for logging
    const existingVersion = await prisma.datasetVersion.findUnique({
      where: { id: params.id },
      select: { label: true },
    })

    // Update the version
    const version = await prisma.datasetVersion.update({
      where: { id: params.id },
      data: { isActive },
      select: {
        id: true,
        label: true,
        isActive: true,
        createdAt: true,
      },
    })

    // Log dataset activation
    if (isActive && existingVersion) {
      const adminEmail = session.user?.email || 'unknown'
      logDatasetChange(adminEmail, 'activate', existingVersion.label, params.id)
    }

    return NextResponse.json({ version })
  } catch (error) {
    console.error('Error updating dataset version:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

