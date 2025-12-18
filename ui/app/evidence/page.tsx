'use client'

import { useEffect, useState } from 'react'
import { fetchDataset, DatasetResponse } from '@/lib/data'
import CorrelationMatrix from '@/components/CorrelationMatrix'
import FactorLoadingsTable from '@/components/FactorLoadingsTable'
import BuildInfoPanel from '@/components/BuildInfoPanel'
import { assertSafeCopyDeep } from '@/lib/guards'

const PAGE_TITLE = 'Evidence'

// Validate page title
try {
  assertSafeCopyDeep({ title: PAGE_TITLE })
} catch (error) {
  console.error('Page title validation failed:', error)
  throw error
}

export default function EvidencePage() {
  const [data, setData] = useState<DatasetResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Build Info Panel - Sidebar */}
          <div className="lg:col-span-1">
            <BuildInfoPanel data={data} />
          </div>

          {/* Main Content - Tables */}
          <div className="lg:col-span-3 space-y-6">
            <CorrelationMatrix data={data} />
            <FactorLoadingsTable data={data} />
          </div>
        </div>
      </div>
    </main>
  )
}
