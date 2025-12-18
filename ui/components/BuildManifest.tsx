'use client'

import { DatasetResponse } from '@/lib/data'
import CitationPopover from './CitationPopover'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  buildManifest: 'Build manifest',
  version: 'Version',
  buildDate: 'Build date',
  pipelineVersion: 'Pipeline version',
  gitCommit: 'Git commit',
  artifacts: 'Artifacts',
}

// Validate copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `BuildManifest.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface BuildManifestProps {
  data: DatasetResponse
}

export default function BuildManifest({ data }: BuildManifestProps) {
  const build = data.build
  const sources = data.sources.sources
  const citations = sources.map(s => s.citation || s.name).filter(Boolean)

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold">{COPY.buildManifest}</h2>
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <dl className="space-y-3">
          <div>
            <dt className="text-sm font-medium text-gray-700 mb-1">{COPY.version}</dt>
            <dd className="text-sm text-gray-900">
              <CitationPopover citations={citations}>{build.version}</CitationPopover>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-700 mb-1">{COPY.buildDate}</dt>
            <dd className="text-sm text-gray-900">
              <CitationPopover citations={citations}>
                {new Date(build.buildDate).toLocaleString()}
              </CitationPopover>
            </dd>
          </div>
          {build.pipelineVersion && (
            <div>
              <dt className="text-sm font-medium text-gray-700 mb-1">{COPY.pipelineVersion}</dt>
              <dd className="text-sm text-gray-900">
                <CitationPopover citations={citations}>{build.pipelineVersion}</CitationPopover>
              </dd>
            </div>
          )}
          {build.gitCommit && (
            <div>
              <dt className="text-sm font-medium text-gray-700 mb-1">{COPY.gitCommit}</dt>
              <dd className="text-sm text-gray-900 font-mono text-xs">
                <CitationPopover citations={citations}>{build.gitCommit}</CitationPopover>
              </dd>
            </div>
          )}
          {build.artifacts && build.artifacts.length > 0 && (
            <div>
              <dt className="text-sm font-medium text-gray-700 mb-1">{COPY.artifacts}</dt>
              <dd className="text-sm text-gray-900">
                <ul className="list-disc list-inside space-y-1">
                  {build.artifacts.map((artifact, idx) => (
                    <li key={idx}>
                      <CitationPopover citations={citations}>{artifact}</CitationPopover>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  )
}

