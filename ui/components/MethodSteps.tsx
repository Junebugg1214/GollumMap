'use client'

import { DatasetResponse } from '@/lib/data'
import CitationPopover from './CitationPopover'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  methods: 'Methods',
  step: 'Step',
  parameters: 'Parameters',
  references: 'References',
}

// Validate copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `MethodSteps.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface MethodStepsProps {
  data: DatasetResponse
}

export default function MethodSteps({ data }: MethodStepsProps) {
  const methods = data.methods.methods
  const sources = data.sources.sources
  const citations = sources.map(s => s.citation || s.name).filter(Boolean)

  if (methods.length === 0) {
    return null
  }

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold">{COPY.methods}</h2>
      <div className="space-y-6">
        {methods.map((method, index) => (
          <div key={method.id} className="border-l-4 border-blue-500 pl-4">
            <div className="flex items-start gap-2 mb-2">
              <span className="font-semibold text-gray-700">{COPY.step} {index + 1}:</span>
              <span className="font-semibold text-gray-900">{method.name}</span>
            </div>
            {method.description && (
              <p className="text-gray-700 mb-3">{method.description}</p>
            )}
            {method.parameters && Object.keys(method.parameters).length > 0 && (
              <div className="mb-3">
                <div className="text-sm font-medium text-gray-700 mb-1">{COPY.parameters}:</div>
                <div className="text-sm text-gray-600 space-y-1 pl-4">
                  {Object.entries(method.parameters).map(([key, value]) => (
                    <div key={key}>
                      <span className="font-medium">{key}:</span>{' '}
                      <CitationPopover citations={citations}>
                        {String(value)}
                      </CitationPopover>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {method.references && method.references.length > 0 && (
              <div>
                <div className="text-sm font-medium text-gray-700 mb-1">{COPY.references}:</div>
                <ul className="text-sm text-gray-600 space-y-1 pl-4">
                  {method.references.map((ref, idx) => (
                    <li key={idx}>
                      <CitationPopover citations={citations}>
                        {ref}
                      </CitationPopover>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

