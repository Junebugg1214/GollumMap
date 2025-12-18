'use client'

import { assertSafeCopyDeep } from '@/lib/guards'
import { useEffect } from 'react'

const DISCLAIMER_COPY = {
  title: 'Research and education use only',
  body: 'This map shows population-level shared genetic liability from published GWAS analyses. It is not diagnostic, not prescriptive, and not intended for patient care.',
}

// Validate disclaimer copy at module load
try {
  assertSafeCopyDeep(DISCLAIMER_COPY, 'DisclaimerBanner')
} catch (error) {
  console.error('Disclaimer copy validation failed:', error)
  throw error
}

export default function DisclaimerBanner() {
  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
      <div className="max-w-7xl mx-auto">
        <div className="text-sm text-amber-800 text-center">
          <p className="font-semibold mb-1">{DISCLAIMER_COPY.title}</p>
          <p>{DISCLAIMER_COPY.body}</p>
        </div>
      </div>
    </div>
  )
}
