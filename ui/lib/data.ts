import { ValidatedArtifacts } from './validate'

/**
 * Response type from /api/data endpoint
 */
export interface DatasetResponse {
  build: ValidatedArtifacts['build_manifest']
  sources: ValidatedArtifacts['sources']
  methods: ValidatedArtifacts['methods']
  disorders: ValidatedArtifacts['disorders']
  factors: ValidatedArtifacts['factors']
  loadings: ValidatedArtifacts['loadings']
  rg: ValidatedArtifacts['rg']
  coords: ValidatedArtifacts['coords']
  loci: ValidatedArtifacts['loci']
}

/**
 * Fetches the active dataset from /api/data
 * Requires authentication
 */
export async function fetchDataset(): Promise<DatasetResponse> {
  const response = await fetch('/api/data', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    cache: 'no-store', // Always fetch fresh data
  })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized - please sign in')
    }
    if (response.status === 404) {
      throw new Error('No active dataset found')
    }
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `Failed to fetch dataset: ${response.statusText}`)
  }

  return response.json()
}

