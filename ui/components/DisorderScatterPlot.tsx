'use client'

import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { assertSafeCopy } from '@/lib/guards'
import { DatasetResponse } from '@/lib/data'

interface DisorderPoint {
  disorderId: string
  disorderName: string
  x: number
  y: number
  topFactorLoading: { factorId: string; factorName: string; loading: number }
  topNeighbors: Array<{ disorderId: string; disorderName: string; rg: number }>
}

interface DisorderScatterPlotProps {
  data: DatasetResponse
  selectedDisorderId: string | null
  onDisorderClick: (disorderId: string) => void
  similarityThreshold: number
  searchQuery: string
}

const TOOLTIP_LABELS = {
  disorder: 'Disorder',
  factor: 'Top factor',
  neighbors: 'Top neighbors',
}

// Validate tooltip labels
Object.entries(TOOLTIP_LABELS).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `DisorderScatterPlot.tooltip.${key}`)
  } catch (error) {
    console.error(`Tooltip label validation failed for ${key}:`, error)
    throw error
  }
})

export default function DisorderScatterPlot({
  data,
  selectedDisorderId,
  onDisorderClick,
  similarityThreshold,
  searchQuery,
}: DisorderScatterPlotProps) {
  // Build disorder points from coordinates and enrich with data
  const disorderMap = new Map(data.disorders.disorders.map(d => [d.id, d]))
  const factorMap = new Map(data.factors.factors.map(f => [f.id, f]))
  
  // Filter coordinates by search query
  const filteredCoords = data.coords.coordinates.filter(coord => {
    if (!searchQuery) return true
    const disorder = disorderMap.get(coord.id)
    if (!disorder) return false
    return disorder.name.toLowerCase().includes(searchQuery.toLowerCase())
  })

  // Build points with enriched data
  const points: DisorderPoint[] = filteredCoords
    .filter(coord => coord.x !== undefined && coord.y !== undefined)
    .map(coord => {
      const disorder = disorderMap.get(coord.id)
      if (!disorder) return null

      // Find top factor loading
      const loadings = data.loadings.loadings.filter(l => l.disorderId === coord.id)
      const topLoading = loadings.reduce((max, l) => 
        Math.abs(l.loading) > Math.abs(max.loading) ? l : max, 
        loadings[0] || { factorId: '', loading: 0 }
      )
      const factor = factorMap.get(topLoading.factorId)

      // Find top neighbors by rg (filtered by threshold)
      const correlations = data.rg.correlations.filter(c => 
        (c.disorderId1 === coord.id || c.disorderId2 === coord.id) &&
        Math.abs(c.rg) >= similarityThreshold
      )
      const neighbors = correlations
        .map(c => {
          const neighborId = c.disorderId1 === coord.id ? c.disorderId2 : c.disorderId1
          const neighbor = disorderMap.get(neighborId)
          return neighbor ? { disorderId: neighborId, disorderName: neighbor.name, rg: c.rg } : null
        })
        .filter((n): n is NonNullable<typeof n> => n !== null)
        .sort((a, b) => Math.abs(b.rg) - Math.abs(a.rg))
        .slice(0, 3)

      return {
        disorderId: coord.id,
        disorderName: disorder.name,
        x: coord.x!,
        y: coord.y!,
        topFactorLoading: {
          factorId: topLoading.factorId,
          factorName: factor?.name || '',
          loading: topLoading.loading,
        },
        topNeighbors: neighbors,
      }
    })
    .filter((p): p is DisorderPoint => p !== null)

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload[0]) return null
    
    const point = payload[0].payload as DisorderPoint
    
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-lg">
        <div className="font-semibold text-sm mb-2">{point.disorderName}</div>
        <div className="text-xs text-gray-600 mb-1">
          {TOOLTIP_LABELS.factor}: {point.topFactorLoading.factorName} ({point.topFactorLoading.loading.toFixed(2)})
        </div>
        {point.topNeighbors.length > 0 && (
          <div className="text-xs text-gray-600">
            <div className="font-medium mb-1">{TOOLTIP_LABELS.neighbors}:</div>
            {point.topNeighbors.map((n, i) => (
              <div key={i} className="pl-2">
                {n.disorderName} (rg: {n.rg.toFixed(2)})
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={600}>
      <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis 
          type="number" 
          dataKey="x" 
          name="X" 
          label={{ value: 'Dimension 1', position: 'insideBottom', offset: -5 }}
        />
        <YAxis 
          type="number" 
          dataKey="y" 
          name="Y" 
          label={{ value: 'Dimension 2', angle: -90, position: 'insideLeft' }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Scatter
          name="Disorders"
          data={points}
          onClick={(data: any) => {
            if (data?.payload) {
              onDisorderClick(data.payload.disorderId)
            }
          }}
          style={{ cursor: 'pointer' }}
        >
          {points.map((point, index) => (
            <Cell
              key={`cell-${index}`}
              fill={selectedDisorderId === point.disorderId ? '#3b82f6' : '#6b7280'}
              stroke={selectedDisorderId === point.disorderId ? '#2563eb' : '#4b5563'}
              strokeWidth={selectedDisorderId === point.disorderId ? 2 : 1}
            />
          ))}
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  )
}

