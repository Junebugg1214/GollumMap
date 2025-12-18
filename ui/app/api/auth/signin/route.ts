import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rate-limit'
import { getClientIP, logSignIn } from '@/lib/logging'

/**
 * Custom sign-in endpoint with rate limiting
 * This endpoint checks rate limits before allowing NextAuth to process the sign-in
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Valid email address is required' },
        { status: 400 }
      )
    }

    // Get client IP for rate limiting
    const ip = getClientIP(request)

    // Check rate limits
    const rateLimit = checkRateLimit(email, ip)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: 'Too many requests. Please try again later.',
          retryAfter: rateLimit.retryAfter,
        },
        { status: 429 }
      )
    }

    // Log sign-in request
    logSignIn(email, ip)

    // Rate limit passed - NextAuth will handle the actual sign-in
    return NextResponse.json({
      success: true,
      message: 'If an account exists with this email, you will receive a sign-in link.',
    })
  } catch (error) {
    console.error('Sign-in error:', error)
    return NextResponse.json(
      { error: 'An error occurred. Please try again.' },
      { status: 500 }
    )
  }
}

