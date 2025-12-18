'use client'

import { useState, FormEvent, useEffect } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const verify = searchParams.get('verify')
  const { data: sessionData, status: sessionStatus } = useSession()

  // Redirect to /map if already signed in
  useEffect(() => {
    if (sessionStatus === 'authenticated' && sessionData) {
      const callbackUrl = searchParams.get('callbackUrl') || '/map'
      router.push(callbackUrl)
    }
  }, [sessionStatus, sessionData, router, searchParams])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setMessage('')

    try {
      // Check rate limiting first
      const rateLimitResponse = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      if (!rateLimitResponse.ok) {
        const data = await rateLimitResponse.json()
        if (rateLimitResponse.status === 429) {
          const minutes = Math.ceil((data.retryAfter || 60) / 60)
          setError(
            `Too many requests. Please try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`
          )
        } else {
          setError(data.error || 'Failed to send sign-in link')
        }
        setIsLoading(false)
        return
      }

      // Rate limit passed - send magic link via NextAuth
      const result = await signIn('email', {
        email,
        redirect: false,
        callbackUrl: '/map',
      })

      if (result?.error) {
        setError('Failed to send sign-in link. Please try again.')
      } else {
        setMessage(
          'Check your email for a sign-in link. The link will expire in 24 hours.'
        )
      }
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-md mx-auto mt-20">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-2xl font-semibold mb-2">Sign in</h1>
          <p className="text-gray-600 mb-6 text-sm">
            Enter your email address to receive a sign-in link.
          </p>

          {verify === '1' && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
              Check your email for the sign-in link.
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email address
              </label>
              <input
                type="email"
                id="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="your@email.com"
                disabled={isLoading}
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Sending...' : 'Send sign-in link'}
            </button>
          </form>

          <p className="mt-6 text-xs text-gray-500 text-center">
            This is a research and educational tool. By signing in, you agree to use this tool
            for research and educational purposes only.
          </p>
        </div>
      </div>
    </main>
  )
}
