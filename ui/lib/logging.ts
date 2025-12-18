import { createHash } from 'crypto'

/**
 * Hash an IP address for privacy-respecting logging
 * Uses SHA-256 with a salt to prevent rainbow table attacks
 */
function hashIP(ip: string): string {
  const salt = process.env.IP_HASH_SALT || 'default-salt-change-in-production'
  return createHash('sha256')
    .update(ip + salt)
    .digest('hex')
    .substring(0, 16) // Use first 16 chars for shorter logs
}

/**
 * Get client IP from request headers
 * Works with both Request and NextRequest
 */
export function getClientIP(request: Request | { headers: Headers | { get: (key: string) => string | null } }): string {
  const headers = 'headers' in request ? request.headers : request
  const getHeader = (key: string) => {
    if (headers instanceof Headers) {
      return headers.get(key)
    }
    return headers.get(key)
  }
  
  const forwarded = getHeader('x-forwarded-for')
  const realIP = getHeader('x-real-ip')
  
  if (forwarded) {
    // Take first IP if multiple
    return forwarded.split(',')[0].trim()
  }
  
  if (realIP) {
    return realIP.trim()
  }
  
  return 'unknown'
}

/**
 * Log sign-in event
 * Logs: timestamp, email, hashed IP
 */
export function logSignIn(email: string, ip: string) {
  const hashedIP = hashIP(ip)
  const timestamp = new Date().toISOString()
  
  console.log(`[SIGN_IN] ${timestamp} email=${email} ip_hash=${hashedIP}`)
}

/**
 * Log dataset version change
 * Logs: timestamp, admin email, action, version label
 */
export function logDatasetChange(
  adminEmail: string,
  action: 'upload' | 'activate',
  versionLabel: string,
  versionId?: string
) {
  const timestamp = new Date().toISOString()
  
  console.log(
    `[DATASET_${action.toUpperCase()}] ${timestamp} admin=${adminEmail} version=${versionLabel} id=${versionId || 'unknown'}`
  )
}

/**
 * Log API data access
 * Logs: timestamp, user email, hashed IP
 */
export function logDataAccess(email: string, ip: string) {
  const hashedIP = hashIP(ip)
  const timestamp = new Date().toISOString()
  
  console.log(`[DATA_ACCESS] ${timestamp} email=${email} ip_hash=${hashedIP}`)
}

