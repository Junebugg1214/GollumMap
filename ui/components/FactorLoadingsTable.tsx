'use client'

import { DatasetResponse } from '@/lib/data'
import CitationPopover from './CitationPopover'
import Link from 'next/link'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  factorLoadings: 'Factor loadings',
  disorder: 'Disorder',
  factor: 'Factor',
  loading: 'Loading',
  jumpToMap: 'View on map',
}

// Validate copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `FactorLoadingsTable.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface FactorLoadingsTableProps {
  data: DatasetResponse
}

export default function FactorLoadingsTable({ data }: FactorLoadingsTableProps) {
  const disorders = data.disorders.disorders
  const factors = data.factors.factors
  const sources = data.sources.sources
  const citations = sources.map(s => s.citation || s.name).filter(Boolean)

  // Build loading matrix
  const loadingMatrix = new Map<string, Map<string, { loading: number; se?: number; pvalue?: number }>>()
  
  disorders.forEach(d => {
    loadingMatrix.set(d.id, new Map())
  })

  data.loadings.loadings.forEach(loading => {
    const disorderMap = loadingMatrix.get(loading.disorderId)
    if (disorderMap) {
      disorderMap.set(loading.factorId, {
        loading: loading.loading,
        se: loading.se,
        pvalue: loading.pvalue,
      })
    }
  })

  // Get color for loading value
  const getColor = (loading: number) => {
    const abs = Math.abs(loading)
    if (abs < 0.2) return 'bg-gray-50'
    if (abs < 0.4) return 'bg-purple-50'
    if (abs < 0.6) return 'bg-purple-100'
    return 'bg-purple-200'
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 overflow-x-auto">
      <h2 className="text-lg font-semibold mb-4">{COPY.factorLoadings}</h2>
      <div className="min-w-full inline-block">
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="text-left p-2 font-medium text-gray-700 sticky left-0 bg-white z-10 border-r border-gray-200">
                {COPY.disorder}
              </th>
              {factors.map(factor => (
                <th
                  key={factor.id}
                  className="p-2 font-medium text-gray-700 text-center min-w-[80px] border-b border-gray-200"
                >
                  {factor.name || factor.id}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {disorders.map((disorder, idx) => (
              <tr key={disorder.id} className={idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                <td className="p-2 font-medium text-gray-900 sticky left-0 bg-inherit z-10 border-r border-gray-200">
                  <div className="flex items-center justify-between">
                    <span>{disorder.name}</span>
                    <Link
                      href={`/map?select=${disorder.id}`}
                      className="text-blue-600 hover:text-blue-800 underline text-xs ml-2"
                    >
                      →
                    </Link>
                  </div>
                </td>
                {factors.map(factor => {
                  const loading = loadingMatrix.get(disorder.id)?.get(factor.id)
                  if (!loading) {
                    return (
                      <td
                        key={factor.id}
                        className="p-2 text-center border border-gray-200"
                      >
                        <span className="text-gray-300">—</span>
                      </td>
                    )
                  }
                  return (
                    <td
                      key={factor.id}
                      className={`p-2 text-center border border-gray-200 ${getColor(loading.loading)}`}
                    >
                      <div className="flex flex-col items-center">
                        <CitationPopover citations={citations}>
                          <span className="font-medium">{loading.loading.toFixed(3)}</span>
                        </CitationPopover>
                        {loading.se && (
                          <span className="text-xs text-gray-500">
                            SE: <CitationPopover citations={citations}>{loading.se.toFixed(3)}</CitationPopover>
                          </span>
                        )}
                        {loading.pvalue && (
                          <span className="text-xs text-gray-500">
                            p: <CitationPopover citations={citations}>{loading.pvalue.toExponential(1)}</CitationPopover>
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

