/**
 * Simple in-memory rate limiting for magic link requests
 * In production, consider using Redis or a dedicated rate limiting service
 */

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

const RATE_LIMIT_WINDOW = 15 * 60 * 1000 // 15 minutes
const MAX_REQUESTS_PER_EMAIL = 3 // Max 3 requests per email per window
const MAX_REQUESTS_PER_IP = 10 // Max 10 requests per IP per window

function getKey(type: 'email' | 'ip', value: string): string {
  return `${type}:${value}`
}

function cleanupExpiredEntries() {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key)
    }
  }
}

export function checkRateLimit(email: string, ip: string): {
  allowed: boolean
  retryAfter?: number
} {
  cleanupExpiredEntries()

  const emailKey = getKey('email', email.toLowerCase())
  const ipKey = getKey('ip', ip)

  const now = Date.now()
  const resetAt = now + RATE_LIMIT_WINDOW

  // Check email rate limit (without incrementing)
  const emailEntry = rateLimitStore.get(emailKey)
  if (emailEntry && emailEntry.resetAt > now) {
    if (emailEntry.count >= MAX_REQUESTS_PER_EMAIL) {
      return {
        allowed: false,
        retryAfter: Math.ceil((emailEntry.resetAt - now) / 1000),
      }
    }
  }

  // Check IP rate limit (without incrementing)
  const ipEntry = rateLimitStore.get(ipKey)
  if (ipEntry && ipEntry.resetAt > now) {
    if (ipEntry.count >= MAX_REQUESTS_PER_IP) {
      return {
        allowed: false,
        retryAfter: Math.ceil((ipEntry.resetAt - now) / 1000),
      }
    }
  }

  // Both checks passed - now increment counters
  if (emailEntry && emailEntry.resetAt > now) {
    emailEntry.count++
  } else {
    rateLimitStore.set(emailKey, { count: 1, resetAt })
  }

  if (ipEntry && ipEntry.resetAt > now) {
    ipEntry.count++
  } else {
    rateLimitStore.set(ipKey, { count: 1, resetAt })
  }

  return { allowed: true }
}

