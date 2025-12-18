'use client'

import { assertSafeCopy } from '@/lib/guards'
import { useEffect } from 'react'

const COPY = {
  embeddingMethod: 'Embedding method',
  similarityThreshold: 'Similarity threshold',
  factorVectors: 'Factor vectors',
  pleiotropyOverlay: 'Pleiotropy overlay',
  searchPlaceholder: 'Search disorders...',
}

// Validate all copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `MapControls.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface MapControlsProps {
  embeddingMethod: 'PCA' | 'MDS'
  onEmbeddingMethodChange: (method: 'PCA' | 'MDS') => void
  similarityThreshold: number
  onSimilarityThresholdChange: (threshold: number) => void
  showFactorVectors: boolean
  onToggleFactorVectors: () => void
  showPleiotropy: boolean
  onTogglePleiotropy: () => void
  searchQuery: string
  onSearchChange: (query: string) => void
}

export default function MapControls({
  embeddingMethod,
  onEmbeddingMethodChange,
  similarityThreshold,
  onSimilarityThresholdChange,
  showFactorVectors,
  onToggleFactorVectors,
  showPleiotropy,
  onTogglePleiotropy,
  searchQuery,
  onSearchChange,
}: MapControlsProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Embedding method selector */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {COPY.embeddingMethod}
          </label>
          <select
            value={embeddingMethod}
            onChange={(e) => onEmbeddingMethodChange(e.target.value as 'PCA' | 'MDS')}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="PCA">PCA</option>
            <option value="MDS">MDS</option>
          </select>
        </div>

        {/* Similarity threshold slider */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {COPY.similarityThreshold}: {similarityThreshold.toFixed(2)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={similarityThreshold}
            onChange={(e) => onSimilarityThresholdChange(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center space-x-2 text-sm">
          <input
            type="checkbox"
            checked={showFactorVectors}
            onChange={onToggleFactorVectors}
            className="rounded border-gray-300"
          />
          <span>{COPY.factorVectors}</span>
        </label>
        <label className="flex items-center space-x-2 text-sm">
          <input
            type="checkbox"
            checked={showPleiotropy}
            onChange={onTogglePleiotropy}
            className="rounded border-gray-300"
          />
          <span>{COPY.pleiotropyOverlay}</span>
        </label>
      </div>

      {/* Search */}
      <div>
        <input
          type="text"
          placeholder={COPY.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
        />
      </div>
    </div>
  )
}

