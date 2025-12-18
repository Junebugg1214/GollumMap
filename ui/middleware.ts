import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const session = await auth()
  const isAuthPage = request.nextUrl.pathname.startsWith('/login')
  const isAuthApi = request.nextUrl.pathname.startsWith('/api/auth')
  const isApiRoute = request.nextUrl.pathname.startsWith('/api/')
  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname.startsWith('/api/admin')

  // Allow auth routes and login page
  if (isAuthApi || isAuthPage) {
    return NextResponse.next()
  }

  // Check authentication
  if (!session) {
    // For API routes, return 401 instead of redirecting
    if (isApiRoute) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // For page routes, redirect to login
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('callbackUrl', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Admin routes are protected by the API endpoints themselves
  // Middleware just ensures authentication exists
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/map/:path*',
    '/evidence/:path*',
    '/methods/:path*',
    '/admin/:path*',
    '/api/:path*',
  ],
}

