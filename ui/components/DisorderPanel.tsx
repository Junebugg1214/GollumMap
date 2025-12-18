'use client'

import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { DatasetResponse } from '@/lib/data'
import CitationPopover from './CitationPopover'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  overview: 'Overview',
  evidence: 'Evidence',
  loci: 'Loci',
  loadings: 'Factor loadings',
  neighbors: 'Neighbors',
  loading: 'Loading',
  factor: 'Factor',
  disorder: 'Disorder',
  correlation: 'Correlation',
  standardError: 'SE',
  pValue: 'p-value',
  locusCount: 'Locus count',
  pleiotropySummary: 'Pleiotropy summary',
  disclaimer: 'These associations represent population-level shared genetic liability. They are not mechanistic or causal.',
}

// Validate all copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `DisorderPanel.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface DisorderPanelProps {
  disorderId: string
  data: DatasetResponse
  onClose: () => void
}

export default function DisorderPanel({ disorderId, data, onClose }: DisorderPanelProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'evidence' | 'loci'>('overview')

  const disorder = data.disorders.disorders.find(d => d.id === disorderId)
  if (!disorder) return null

  const loadings = data.loadings.loadings.filter(l => l.disorderId === disorderId)
  const correlations = data.rg.correlations.filter(c => 
    c.disorderId1 === disorderId || c.disorderId2 === disorderId
  )
  const loci = data.loci.loci.filter(l => 
    l.disorderIds?.includes(disorderId)
  )

  // Get sources for citations
  const sources = data.sources.sources

  // Build neighbors list
  const neighbors = correlations.map(c => {
    const neighborId = c.disorderId1 === disorderId ? c.disorderId2 : c.disorderId1
    const neighbor = data.disorders.disorders.find(d => d.id === neighborId)
    return neighbor ? { ...neighbor, rg: c.rg, se: c.se, pvalue: c.pvalue } : null
  }).filter((n): n is NonNullable<typeof n> => n !== null)
    .sort((a, b) => Math.abs(b.rg) - Math.abs(a.rg))

  // Prepare loading bar chart data
  const loadingChartData = loadings.map(l => {
    const factor = data.factors.factors.find(f => f.id === l.factorId)
    return {
      factor: factor?.name || l.factorId,
      loading: l.loading,
    }
  }).sort((a, b) => Math.abs(b.loading) - Math.abs(a.loading))

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-20 z-40"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-gray-200 shadow-xl z-50 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold">{disorder.name}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Close panel"
          >
            ✕
          </button>
        </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 flex">
        {(['overview', 'evidence', 'loci'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-4 py-2 text-sm font-medium ${
              activeTab === tab
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {COPY[tab]}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-4">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Loadings Bar Chart */}
            <div>
              <h3 className="text-sm font-semibold mb-3">{COPY.loadings}</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={loadingChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="factor" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="loading" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Neighbors List */}
            <div>
              <h3 className="text-sm font-semibold mb-3">{COPY.neighbors}</h3>
              <div className="space-y-2">
                {neighbors.slice(0, 10).map(neighbor => (
                  <div key={neighbor.id} className="p-2 border border-gray-200 rounded text-sm">
                    <div className="font-medium">{neighbor.name}</div>
                    <div className="text-gray-600">
                      <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>
                        rg: {neighbor.rg.toFixed(3)}
                      </CitationPopover>
                      {neighbor.se && (
                        <> (SE: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{neighbor.se.toFixed(3)}</CitationPopover>)</>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Evidence Tab */}
        {activeTab === 'evidence' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-3">{COPY.loadings}</h3>
              <div className="space-y-2">
                {loadings.map(loading => {
                  const factor = data.factors.factors.find(f => f.id === loading.factorId)
                  return (
                    <div key={loading.factorId} className="p-3 border border-gray-200 rounded text-sm">
                      <div className="font-medium">{factor?.name || loading.factorId}</div>
                      <div className="text-gray-600 space-y-1">
                        <div>
                          {COPY.loading}: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{loading.loading.toFixed(3)}</CitationPopover>
                        </div>
                        {loading.se && (
                          <div>
                            {COPY.standardError}: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{loading.se.toFixed(3)}</CitationPopover>
                          </div>
                        )}
                        {loading.pvalue && (
                          <div>
                            {COPY.pValue}: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{loading.pvalue.toExponential(2)}</CitationPopover>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-3">{COPY.correlation}</h3>
              <div className="space-y-2">
                {correlations.map(c => {
                  const otherId = c.disorderId1 === disorderId ? c.disorderId2 : c.disorderId1
                  const other = data.disorders.disorders.find(d => d.id === otherId)
                  return (
                    <div key={`${c.disorderId1}-${c.disorderId2}`} className="p-3 border border-gray-200 rounded text-sm">
                      <div className="font-medium">{other?.name || otherId}</div>
                      <div className="text-gray-600 space-y-1">
                        <div>
                          rg: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{c.rg.toFixed(3)}</CitationPopover>
                        </div>
                        {c.se && (
                          <div>
                            {COPY.standardError}: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{c.se.toFixed(3)}</CitationPopover>
                          </div>
                        )}
                        {c.pvalue && (
                          <div>
                            {COPY.pValue}: <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>{c.pvalue.toExponential(2)}</CitationPopover>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Loci Tab */}
        {activeTab === 'loci' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-3">{COPY.locusCount}</h3>
              <div className="text-2xl font-bold">
                <CitationPopover citations={sources.map(s => s.citation || s.name).filter(Boolean)}>
                  {loci.length}
                </CitationPopover>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-3">{COPY.pleiotropySummary}</h3>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded text-sm text-amber-800">
                {COPY.disclaimer}
              </div>
              <div className="mt-3 text-sm text-gray-600">
                <p>
                  Shared loci across disorders: {new Set(loci.flatMap(l => l.disorderIds || [])).size}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </>
  )
}

