'use client'

import { useEffect, useState } from 'react'
import { fetchDataset, DatasetResponse } from '@/lib/data'
import MethodSteps from '@/components/MethodSteps'
import BuildManifest from '@/components/BuildManifest'
import { assertSafeCopyDeep } from '@/lib/guards'

const COPY = {
  title: 'Methods',
  whatIsTitle: 'What this map represents',
  whatIsText: 'This map visualizes population-level patterns of shared genetic liability across psychiatric disorders. It is based on genetic correlation analyses derived from genome-wide association studies (GWAS). The map shows statistical associations between disorders at the population level, not individual-level predictions or causal relationships.',
  whatIsNotTitle: 'What this map is not',
  whatIsNotText: 'This map does not provide diagnostic information, treatment guidance, or individual-level risk assessments. It does not establish causal relationships between genetic variants and disorders. The associations shown are population-level patterns that may not apply to specific individuals or populations.',
  limitationsTitle: 'Limitations',
  ancestryConstraints: 'Ancestry constraints: The underlying GWAS data are primarily from individuals of European ancestry. Patterns observed here may not generalize to other ancestral populations.',
  diagnosticHeterogeneity: 'Diagnostic heterogeneity: Psychiatric diagnoses reflect clinical categories that may not align with underlying biological mechanisms. Different diagnostic criteria and clinical practices may affect the observed patterns.',
  nonCausality: 'Non-causality: Genetic correlations reflect shared genetic influences but do not indicate causal relationships. Correlated disorders may share common genetic risk factors without one causing the other.',
  dataPostureTitle: 'Data posture',
  dataPostureText: 'This application serves only derived artifacts generated from GWAS summary statistics. Raw GWAS data are not distributed, accessed, or stored by this application. All data presented here are aggregated, population-level statistics that have been processed through validated analytical pipelines.',
  noRawData: 'No raw individual-level genetic data are available through this application.',
}

// Validate all copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopyDeep({ [key]: value })
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

export default function MethodsPage() {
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
        <div className="max-w-4xl mx-auto p-8">
          <h1 className="text-3xl font-bold mb-6">{COPY.title}</h1>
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
        <div className="max-w-4xl mx-auto p-8">
          <h1 className="text-3xl font-bold mb-6">{COPY.title}</h1>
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
      <div className="max-w-4xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-8">{COPY.title}</h1>

        <div className="space-y-8">
          {/* What this map represents */}
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-3">{COPY.whatIsTitle}</h2>
            <p className="text-gray-700 leading-relaxed">{COPY.whatIsText}</p>
          </section>

          {/* What this map is not */}
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-3">{COPY.whatIsNotTitle}</h2>
            <p className="text-gray-700 leading-relaxed">{COPY.whatIsNotText}</p>
          </section>

          {/* Method Steps */}
          {data.methods.methods.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <MethodSteps data={data} />
            </div>
          )}

          {/* Limitations */}
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">{COPY.limitationsTitle}</h2>
            <div className="space-y-4">
              <div className="border-l-4 border-amber-400 pl-4">
                <h3 className="font-medium text-gray-900 mb-2">Ancestry constraints</h3>
                <p className="text-gray-700 text-sm">{COPY.ancestryConstraints}</p>
              </div>
              <div className="border-l-4 border-amber-400 pl-4">
                <h3 className="font-medium text-gray-900 mb-2">Diagnostic heterogeneity</h3>
                <p className="text-gray-700 text-sm">{COPY.diagnosticHeterogeneity}</p>
              </div>
              <div className="border-l-4 border-amber-400 pl-4">
                <h3 className="font-medium text-gray-900 mb-2">Non-causality</h3>
                <p className="text-gray-700 text-sm">{COPY.nonCausality}</p>
              </div>
            </div>
          </section>

          {/* Data Posture */}
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-3">{COPY.dataPostureTitle}</h2>
            <p className="text-gray-700 leading-relaxed mb-3">{COPY.dataPostureText}</p>
            <p className="text-gray-700 text-sm font-medium">{COPY.noRawData}</p>
          </section>

          {/* Build Manifest */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <BuildManifest data={data} />
          </div>
        </div>
      </div>
    </main>
  )
}
