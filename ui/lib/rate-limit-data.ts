/**
 * Rate limiting for /api/data calls per IP
 * Separate from magic link rate limiting
 */

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS_PER_IP = 60 // Max 60 requests per IP per minute

function cleanupExpiredEntries() {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key)
    }
  }
}

export function checkDataRateLimit(ip: string): {
  allowed: boolean
  retryAfter?: number
} {
  cleanupExpiredEntries()

  const now = Date.now()
  const resetAt = now + RATE_LIMIT_WINDOW

  const ipEntry = rateLimitStore.get(ip)
  if (ipEntry) {
    if (ipEntry.resetAt > now) {
      if (ipEntry.count >= MAX_REQUESTS_PER_IP) {
        return {
          allowed: false,
          retryAfter: Math.ceil((ipEntry.resetAt - now) / 1000),
        }
      }
      ipEntry.count++
    } else {
      rateLimitStore.set(ip, { count: 1, resetAt })
    }
  } else {
    rateLimitStore.set(ip, { count: 1, resetAt })
  }

  return { allowed: true }
}

