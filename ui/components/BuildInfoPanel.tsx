'use client'

import { DatasetResponse } from '@/lib/data'
import CitationPopover from './CitationPopover'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  buildInfo: 'Build information',
  version: 'Version',
  buildDate: 'Build date',
  pipelineVersion: 'Pipeline version',
  methods: 'Methods',
}

// Validate copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `BuildInfoPanel.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface BuildInfoPanelProps {
  data: DatasetResponse
}

export default function BuildInfoPanel({ data }: BuildInfoPanelProps) {
  const build = data.build
  const methods = data.methods.methods
  const sources = data.sources.sources
  const citations = sources.map(s => s.citation || s.name).filter(Boolean)

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <h2 className="text-lg font-semibold mb-4">{COPY.buildInfo}</h2>
      <div className="space-y-3 text-sm">
        <div>
          <span className="font-medium text-gray-700">{COPY.version}:</span>{' '}
          <CitationPopover citations={citations}>{build.version}</CitationPopover>
        </div>
        <div>
          <span className="font-medium text-gray-700">{COPY.buildDate}:</span>{' '}
          <CitationPopover citations={citations}>
            {new Date(build.buildDate).toLocaleDateString()}
          </CitationPopover>
        </div>
        {build.pipelineVersion && (
          <div>
            <span className="font-medium text-gray-700">{COPY.pipelineVersion}:</span>{' '}
            <CitationPopover citations={citations}>{build.pipelineVersion}</CitationPopover>
          </div>
        )}
        {methods.length > 0 && (
          <div>
            <span className="font-medium text-gray-700 mb-2 block">{COPY.methods}:</span>
            <div className="space-y-2 pl-4">
              {methods.map(method => (
                <div key={method.id} className="border-l-2 border-gray-200 pl-3">
                  <div className="font-medium">{method.name}</div>
                  {method.description && (
                    <div className="text-gray-600 text-xs mt-1">{method.description}</div>
                  )}
                  {method.references && method.references.length > 0 && (
                    <div className="text-xs text-gray-500 mt-1">
                      References:{' '}
                      {method.references.map((ref, idx) => (
                        <CitationPopover key={idx} citations={citations}>
                          <span className="underline">{ref}</span>
                        </CitationPopover>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

