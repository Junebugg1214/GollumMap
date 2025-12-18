import { auth } from './auth'

/**
 * Check if the current user is an admin
 * Admins are defined by ADMIN_EMAILS environment variable (comma-separated)
 */
export async function isAdmin(): Promise<boolean> {
  const session = await auth()
  if (!session?.user?.email) {
    return false
  }

  const adminEmails = process.env.ADMIN_EMAILS?.split(',').map(email => email.trim().toLowerCase()) || []
  return adminEmails.includes(session.user.email.toLowerCase())
}

/**
 * Get admin emails from environment variable
 * For display purposes only
 */
export function getAdminEmails(): string[] {
  return process.env.ADMIN_EMAILS?.split(',').map(email => email.trim()) || []
}

