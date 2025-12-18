'use client'

import { DatasetResponse } from '@/lib/data'
import CitationPopover from './CitationPopover'
import Link from 'next/link'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  correlation: 'Correlation',
  disorder: 'Disorder',
  jumpToMap: 'View on map',
}

// Validate copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `CorrelationMatrix.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface CorrelationMatrixProps {
  data: DatasetResponse
}

export default function CorrelationMatrix({ data }: CorrelationMatrixProps) {
  const disorders = data.disorders.disorders
  const sources = data.sources.sources
  const citations = sources.map(s => s.citation || s.name).filter(Boolean)

  // Build correlation matrix
  const matrix = new Map<string, Map<string, { rg: number; se?: number; pvalue?: number }>>()
  
  disorders.forEach(d => {
    matrix.set(d.id, new Map())
  })

  data.rg.correlations.forEach(corr => {
    const d1 = corr.disorderId1
    const d2 = corr.disorderId2
    if (matrix.has(d1) && matrix.has(d2)) {
      matrix.get(d1)!.set(d2, { rg: corr.rg, se: corr.se, pvalue: corr.pvalue })
      matrix.get(d2)!.set(d1, { rg: corr.rg, se: corr.se, pvalue: corr.pvalue })
    }
  })

  // Get color for correlation value
  const getColor = (rg: number) => {
    const abs = Math.abs(rg)
    if (abs < 0.2) return 'bg-gray-50'
    if (abs < 0.4) return 'bg-blue-50'
    if (abs < 0.6) return 'bg-blue-100'
    return 'bg-blue-200'
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 overflow-x-auto">
      <h2 className="text-lg font-semibold mb-4">{COPY.correlation}</h2>
      <div className="min-w-full inline-block">
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="text-left p-2 font-medium text-gray-700 sticky left-0 bg-white z-10 border-r border-gray-200">
                {COPY.disorder}
              </th>
              {disorders.map(disorder => (
                <th
                  key={disorder.id}
                  className="p-2 font-medium text-gray-700 text-center min-w-[80px] border-b border-gray-200"
                >
                  <div className="flex flex-col items-center">
                    <Link
                      href={`/map?select=${disorder.id}`}
                      className="text-blue-600 hover:text-blue-800 underline text-xs mb-1"
                    >
                      {COPY.jumpToMap}
                    </Link>
                    <span className="text-xs">{disorder.abbreviation || disorder.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {disorders.map((disorder1, idx) => (
              <tr key={disorder1.id} className={idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                <td className="p-2 font-medium text-gray-900 sticky left-0 bg-inherit z-10 border-r border-gray-200">
                  <div className="flex items-center justify-between">
                    <span>{disorder1.name}</span>
                    <Link
                      href={`/map?select=${disorder1.id}`}
                      className="text-blue-600 hover:text-blue-800 underline text-xs ml-2"
                    >
                      →
                    </Link>
                  </div>
                </td>
                {disorders.map(disorder2 => {
                  const corr = matrix.get(disorder1.id)?.get(disorder2.id)
                  if (disorder1.id === disorder2.id) {
                    return (
                      <td
                        key={disorder2.id}
                        className="p-2 text-center bg-gray-100 border border-gray-200"
                      >
                        <span className="text-gray-400">—</span>
                      </td>
                    )
                  }
                  if (!corr) {
                    return (
                      <td
                        key={disorder2.id}
                        className="p-2 text-center border border-gray-200"
                      >
                        <span className="text-gray-300">—</span>
                      </td>
                    )
                  }
                  return (
                    <td
                      key={disorder2.id}
                      className={`p-2 text-center border border-gray-200 ${getColor(corr.rg)}`}
                    >
                      <div className="flex flex-col items-center">
                        <CitationPopover citations={citations}>
                          <span className="font-medium">{corr.rg.toFixed(3)}</span>
                        </CitationPopover>
                        {corr.se && (
                          <span className="text-xs text-gray-500">
                            SE: <CitationPopover citations={citations}>{corr.se.toFixed(3)}</CitationPopover>
                          </span>
                        )}
                        {corr.pvalue && (
                          <span className="text-xs text-gray-500">
                            p: <CitationPopover citations={citations}>{corr.pvalue.toExponential(1)}</CitationPopover>
                          </span>
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

