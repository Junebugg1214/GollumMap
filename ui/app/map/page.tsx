'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { fetchDataset, DatasetResponse } from '@/lib/data'
import DisorderScatterPlot from '@/components/DisorderScatterPlot'
import MapControls from '@/components/MapControls'
import DisorderPanel from '@/components/DisorderPanel'
import { assertSafeCopyDeep } from '@/lib/guards'

const PAGE_TITLE = 'Genomic Map'

// Validate page title
try {
  assertSafeCopyDeep({ title: PAGE_TITLE })
} catch (error) {
  console.error('Page title validation failed:', error)
  throw error
}

export default function MapPage() {
  const [data, setData] = useState<DatasetResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Map controls state
  const [embeddingMethod, setEmbeddingMethod] = useState<'PCA' | 'MDS'>('PCA')
  const [similarityThreshold, setSimilarityThreshold] = useState(0.3)
  const [showFactorVectors, setShowFactorVectors] = useState(false)
  const [showPleiotropy, setShowPleiotropy] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  
  // Selected disorder - check URL params for initial selection
  const searchParams = useSearchParams()
  const [selectedDisorderId, setSelectedDisorderId] = useState<string | null>(null)

  // Check for select query parameter on mount
  useEffect(() => {
    const selectId = searchParams.get('select')
    if (selectId && data) {
      // Verify disorder exists
      const disorder = data.disorders.disorders.find(d => d.id === selectId)
      if (disorder) {
        setSelectedDisorderId(selectId)
      }
    }
  }, [data, searchParams])

  useEffect(() => {
    async function loadData() {
      try {
        const dataset = await fetchDataset()
        // Validate all UI copy in the dataset
        assertSafeCopyDeep(dataset)
        setData(dataset)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto p-8">
          <h1 className="text-3xl font-bold mb-6">{PAGE_TITLE}</h1>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <p className="text-gray-600">Loading dataset...</p>
          </div>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto p-8">
          <h1 className="text-3xl font-bold mb-6">{PAGE_TITLE}</h1>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <p className="text-red-600">Error: {error}</p>
          </div>
        </div>
      </main>
    )
  }

  if (!data) {
    return null
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">{PAGE_TITLE}</h1>
        
        {/* Controls */}
        <div className="mb-6">
          <MapControls
            embeddingMethod={embeddingMethod}
            onEmbeddingMethodChange={setEmbeddingMethod}
            similarityThreshold={similarityThreshold}
            onSimilarityThresholdChange={setSimilarityThreshold}
            showFactorVectors={showFactorVectors}
            onToggleFactorVectors={() => setShowFactorVectors(!showFactorVectors)}
            showPleiotropy={showPleiotropy}
            onTogglePleiotropy={() => setShowPleiotropy(!showPleiotropy)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </div>

        {/* Scatter Plot */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          <DisorderScatterPlot
            data={data}
            selectedDisorderId={selectedDisorderId}
            onDisorderClick={setSelectedDisorderId}
            similarityThreshold={similarityThreshold}
            searchQuery={searchQuery}
          />
        </div>

        {/* Disorder Panel */}
        {selectedDisorderId && (
          <DisorderPanel
            disorderId={selectedDisorderId}
            data={data}
            onClose={() => setSelectedDisorderId(null)}
          />
        )}
      </div>
    </main>
  )
}
