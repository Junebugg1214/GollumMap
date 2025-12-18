'use client'

import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  reportIssue: 'Report issue',
}

// Validate copy
try {
  assertSafeCopy(COPY.reportIssue, 'Footer.reportIssue')
} catch (error) {
  console.error('Footer copy validation failed:', error)
  throw error
}

export default function Footer() {
  const reportEmail = process.env.NEXT_PUBLIC_REPORT_EMAIL || 'support@example.com'
  const reportSubject = encodeURIComponent('Issue Report - Psychiatric Genomic Map')
  const reportBody = encodeURIComponent(
    'Please describe the issue you encountered:\n\n'
  )
  const mailtoLink = `mailto:${reportEmail}?subject=${reportSubject}&body=${reportBody}`

  return (
    <footer className="border-t border-gray-200 bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center text-sm text-gray-600">
          <div>
            <span>Research/Education Tool - Not for Diagnosis/Treatment</span>
          </div>
          <div>
            <a
              href={mailtoLink}
              className="text-blue-600 hover:text-blue-800 underline"
            >
              {COPY.reportIssue}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

