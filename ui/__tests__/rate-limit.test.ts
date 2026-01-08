import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { checkRateLimit } from '../lib/rate-limit'

describe('Rate Limiting', () => {
  // Save original Date.now
  const originalDateNow = Date.now

  beforeEach(() => {
    // Reset the module state by clearing the Map
    // Since rateLimitStore is module-scoped, we need to work around it
    // by testing the behavior through multiple calls
  })

  afterEach(() => {
    // Restore Date.now
    Date.now = originalDateNow
    vi.useRealTimers()
  })

  describe('checkRateLimit - basic functionality', () => {
    it('should allow the first request', () => {
      const result = checkRateLimit('test@example.com', '192.168.1.1')
      expect(result.allowed).toBe(true)
      expect(result.retryAfter).toBeUndefined()
    })

    it('should allow requests within the limit', () => {
      const email = 'user1@example.com'
      const ip = '192.168.1.100'

      // First request
      let result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)

      // Second request
      result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)

      // Third request (at the limit for email)
      result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)
    })
  })

  describe('Email rate limiting', () => {
    it('should block requests exceeding email rate limit (3 per window)', () => {
      const email = 'limited@example.com'
      const ip1 = '192.168.1.2'
      const ip2 = '192.168.1.3'

      // Make 3 requests from different IPs but same email
      checkRateLimit(email, ip1)
      checkRateLimit(email, ip2)
      checkRateLimit(email, ip1)

      // 4th request should be blocked
      const result = checkRateLimit(email, ip2)
      expect(result.allowed).toBe(false)
      expect(result.retryAfter).toBeDefined()
      expect(result.retryAfter).toBeGreaterThan(0)
    })

    it('should be case-insensitive for email addresses', () => {
      const ip = '192.168.1.4'

      // Make requests with different case variations
      checkRateLimit('Test@Example.com', ip)
      checkRateLimit('test@example.com', ip)
      checkRateLimit('TEST@EXAMPLE.COM', ip)

      // 4th request should be blocked (all counted as same email)
      const result = checkRateLimit('TeSt@ExAmPlE.cOm', ip)
      expect(result.allowed).toBe(false)
      expect(result.retryAfter).toBeDefined()
    })

    it('should return correct retryAfter value for blocked email requests', () => {
      const email = 'retry@example.com'
      const ip = '192.168.1.5'

      // Exhaust the limit
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)

      // Check retryAfter on blocked request
      const result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(false)
      expect(result.retryAfter).toBeDefined()
      // Should be around 900 seconds (15 minutes)
      expect(result.retryAfter!).toBeGreaterThan(890)
      expect(result.retryAfter!).toBeLessThanOrEqual(900)
    })
  })

  describe('IP rate limiting', () => {
    it('should block requests exceeding IP rate limit (10 per window)', () => {
      const ip = '10.0.0.100'
      const emails = [
        'iplimit1@example.com',
        'iplimit2@example.com',
        'iplimit3@example.com',
        'iplimit4@example.com',
        'iplimit5@example.com',
        'iplimit6@example.com',
        'iplimit7@example.com',
        'iplimit8@example.com',
        'iplimit9@example.com',
        'iplimit10@example.com',
      ]

      // Make 10 requests from different emails but same IP
      for (const email of emails) {
        const result = checkRateLimit(email, ip)
        expect(result.allowed).toBe(true)
      }

      // 11th request should be blocked
      const result = checkRateLimit('iplimit11@example.com', ip)
      expect(result.allowed).toBe(false)
      expect(result.retryAfter).toBeDefined()
      expect(result.retryAfter).toBeGreaterThan(0)
    })

    it('should return correct retryAfter value for blocked IP requests', () => {
      const ip = '10.0.0.101'

      // Exhaust the IP limit
      for (let i = 0; i < 10; i++) {
        checkRateLimit(`ipretry${i}@example.com`, ip)
      }

      // Check retryAfter on blocked request
      const result = checkRateLimit('ipretryextra@example.com', ip)
      expect(result.allowed).toBe(false)
      expect(result.retryAfter).toBeDefined()
      // Should be around 900 seconds (15 minutes)
      expect(result.retryAfter!).toBeGreaterThan(890)
      expect(result.retryAfter!).toBeLessThanOrEqual(900)
    })

    it('should track different IPs independently', () => {
      const email = 'shared@example.com'

      // Make 3 requests from different IPs
      checkRateLimit(email, '192.168.1.8')
      checkRateLimit(email, '192.168.1.9')
      checkRateLimit(email, '192.168.1.10')

      // Email limit reached, should be blocked
      const result = checkRateLimit(email, '192.168.1.11')
      expect(result.allowed).toBe(false)
    })
  })

  describe('Time-based behavior', () => {
    it('should reset limits after time window expires', () => {
      vi.useFakeTimers()
      const baseTime = 1000000000000 // Arbitrary timestamp
      vi.setSystemTime(baseTime)

      const email = 'timelimit@example.com'
      const ip = '192.168.1.12'

      // Exhaust the email limit
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)

      // Should be blocked
      let result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(false)

      // Advance time by 15 minutes + 1 second
      vi.advanceTimersByTime(15 * 60 * 1000 + 1000)

      // Should be allowed again (new window)
      result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)
    })

    it('should clean up expired entries', () => {
      vi.useFakeTimers()
      const baseTime = 1000000000000
      vi.setSystemTime(baseTime)

      const email = 'cleanup@example.com'
      const ip = '192.168.1.13'

      // Make a request
      checkRateLimit(email, ip)

      // Advance time past the window
      vi.advanceTimersByTime(16 * 60 * 1000)

      // Make another request (should trigger cleanup)
      const result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)

      // This should be counted as the first request in a new window
      // Make 2 more to reach the limit
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)

      // 4th request should be blocked
      const blockedResult = checkRateLimit(email, ip)
      expect(blockedResult.allowed).toBe(false)
    })

    it('should handle requests at the boundary of time windows', () => {
      vi.useFakeTimers()
      const baseTime = 1000000000000
      vi.setSystemTime(baseTime)

      const email = 'boundary@example.com'
      const ip = '192.168.1.14'

      // Make 3 requests
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)

      // Advance time to just before window expires
      vi.advanceTimersByTime(15 * 60 * 1000 - 100)

      // Should still be blocked
      let result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(false)

      // Advance past the window
      vi.advanceTimersByTime(200)

      // Should be allowed
      result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)
    })
  })

  describe('Email and IP interaction', () => {
    it('should block on email limit even if IP has quota', () => {
      const email = 'blockemail@example.com'
      const ip = '192.168.1.15'

      // Exhaust email limit
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)

      // Should be blocked by email limit (IP only has 3 requests)
      const result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(false)
    })

    it('should block on IP limit even if email has quota', () => {
      const ip = '10.0.0.200'

      // Exhaust IP limit with different emails
      for (let i = 0; i < 10; i++) {
        checkRateLimit(`ipquota${i}@test.com`, ip)
      }

      // New email but same IP - should be blocked by IP limit
      const result = checkRateLimit('ipquotanew@test.com', ip)
      expect(result.allowed).toBe(false)
    })

    it('should allow requests when both email and IP are under limits', () => {
      const email = 'under@example.com'
      const ip = '192.168.1.17'

      // Make 2 requests (under both limits)
      let result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)

      result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(true)
    })
  })

  describe('Edge cases', () => {
    it('should handle empty email strings', () => {
      const result = checkRateLimit('', '192.168.1.18')
      expect(result.allowed).toBe(true)
    })

    it('should handle IPv6 addresses', () => {
      const email = 'ipv6@example.com'
      const ipv6 = '2001:0db8:85a3:0000:0000:8a2e:0370:7334'

      const result = checkRateLimit(email, ipv6)
      expect(result.allowed).toBe(true)
    })

    it('should handle multiple rapid requests', () => {
      const email = 'rapid@example.com'
      const ip = '192.168.1.19'

      // Make requests in rapid succession
      const results = []
      for (let i = 0; i < 5; i++) {
        results.push(checkRateLimit(email, ip))
      }

      // First 3 should be allowed
      expect(results[0].allowed).toBe(true)
      expect(results[1].allowed).toBe(true)
      expect(results[2].allowed).toBe(true)

      // 4th and 5th should be blocked
      expect(results[3].allowed).toBe(false)
      expect(results[4].allowed).toBe(false)
    })

    it('should maintain separate counters for different emails', () => {
      const ip = '192.168.1.20'

      // Email 1: make 3 requests
      checkRateLimit('email1@test.com', ip)
      checkRateLimit('email1@test.com', ip)
      checkRateLimit('email1@test.com', ip)

      // Email 2: should still be allowed (different counter)
      const result = checkRateLimit('email2@test.com', ip)
      expect(result.allowed).toBe(true)
    })

    it('should calculate retryAfter correctly as time passes', () => {
      vi.useFakeTimers()
      const baseTime = 1000000000000
      vi.setSystemTime(baseTime)

      const email = 'retryafter@example.com'
      const ip = '192.168.1.21'

      // Exhaust limit
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)
      checkRateLimit(email, ip)

      // Check retryAfter immediately
      let result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(false)
      const initialRetryAfter = result.retryAfter!
      expect(initialRetryAfter).toBeGreaterThan(890)

      // Advance time by 5 minutes
      vi.advanceTimersByTime(5 * 60 * 1000)

      // Check retryAfter again
      result = checkRateLimit(email, ip)
      expect(result.allowed).toBe(false)
      const laterRetryAfter = result.retryAfter!

      // Should be about 5 minutes (300 seconds) less
      expect(laterRetryAfter).toBeLessThan(initialRetryAfter)
      expect(laterRetryAfter).toBeGreaterThan(590) // ~10 minutes left
      expect(laterRetryAfter).toBeLessThan(610)
    })
  })

  describe('Concurrent users', () => {
    it('should handle multiple independent users correctly', () => {
      // User 1
      const user1Email = 'user1@test.com'
      const user1IP = '192.168.1.22'

      // User 2
      const user2Email = 'user2@test.com'
      const user2IP = '192.168.1.23'

      // Both users make requests
      let result1 = checkRateLimit(user1Email, user1IP)
      let result2 = checkRateLimit(user2Email, user2IP)

      expect(result1.allowed).toBe(true)
      expect(result2.allowed).toBe(true)

      // User 1 exhausts their limit
      checkRateLimit(user1Email, user1IP)
      checkRateLimit(user1Email, user1IP)
      result1 = checkRateLimit(user1Email, user1IP)

      // User 1 should be blocked
      expect(result1.allowed).toBe(false)

      // User 2 should still be allowed
      result2 = checkRateLimit(user2Email, user2IP)
      expect(result2.allowed).toBe(true)
    })
  })
})
