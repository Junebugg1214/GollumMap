'use client'

import { useEffect, useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { assertSafeCopy } from '@/lib/guards'

const COPY = {
  title: 'Dataset Management',
  uploadTitle: 'Upload Dataset',
  uploadDescription: 'Upload a ZIP file containing the 9 required JSON artifacts',
  selectFile: 'Select ZIP file',
  setActive: 'Set as active version',
  upload: 'Upload',
  uploading: 'Uploading...',
  versions: 'Dataset Versions',
  label: 'Label',
  createdAt: 'Created',
  active: 'Active',
  setActiveButton: 'Set Active',
  noVersions: 'No dataset versions found',
  error: 'Error',
  success: 'Success',
}

// Validate copy
Object.entries(COPY).forEach(([key, value]) => {
  try {
    assertSafeCopy(value, `AdminDatasets.${key}`)
  } catch (error) {
    console.error(`Copy validation failed for ${key}:`, error)
    throw error
  }
})

interface DatasetVersion {
  id: string
  label: string
  isActive: boolean
  createdAt: string
}

export default function AdminDatasetsPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [setActive, setSetActive] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [versions, setVersions] = useState<DatasetVersion[]>([])
  const [loading, setLoading] = useState(true)

  // Check admin access and load versions
  useEffect(() => {
    async function checkAccessAndLoad() {
      try {
        const response = await fetch('/api/admin/datasets')
        if (response.status === 403) {
          router.push('/map')
          return
        }
        if (!response.ok) {
          throw new Error('Failed to load dataset versions')
        }
        const data = await response.json()
        setVersions(data.versions)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }

    checkAccessAndLoad()
  }, [router])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!file) {
      setError('Please select a file')
      return
    }

    setUploading(true)
    setError(null)
    setSuccess(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('setActive', String(setActive))

      const response = await fetch('/api/admin/datasets', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      setSuccess(`Dataset version "${data.version.label}" uploaded successfully`)
      setFile(null)
      
      // Reset file input
      const fileInput = document.getElementById('file-input') as HTMLInputElement
      if (fileInput) {
        fileInput.value = ''
      }

      // Reload versions
      const versionsResponse = await fetch('/api/admin/datasets')
      if (versionsResponse.ok) {
        const versionsData = await versionsResponse.json()
        setVersions(versionsData.versions)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSetActive = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/datasets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: true }),
      })

      if (!response.ok) {
        throw new Error('Failed to set active version')
      }

      // Reload versions
      const versionsResponse = await fetch('/api/admin/datasets')
      if (versionsResponse.ok) {
        const versionsData = await versionsResponse.json()
        setVersions(versionsData.versions)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set active version')
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto p-8">
          <h1 className="text-3xl font-bold mb-6">{COPY.title}</h1>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">{COPY.title}</h1>

        {/* Upload Form */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">{COPY.uploadTitle}</h2>
          <p className="text-sm text-gray-600 mb-4">{COPY.uploadDescription}</p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
              {COPY.error}: {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
              {COPY.success}: {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="file-input" className="block text-sm font-medium text-gray-700 mb-1">
                {COPY.selectFile}
              </label>
              <input
                id="file-input"
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                required
                disabled={uploading}
              />
              <p className="mt-1 text-xs text-gray-500">
                Maximum size: 10MB. Must contain: build_manifest.json, sources.json, methods.json, disorders.json, factors.json, loadings.json, rg.json, coords.json, loci.json
              </p>
            </div>

            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={setActive}
                  onChange={(e) => setSetActive(e.target.checked)}
                  className="rounded border-gray-300"
                  disabled={uploading}
                />
                <span className="text-sm">{COPY.setActive}</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? COPY.uploading : COPY.upload}
            </button>
          </form>
        </div>

        {/* Versions List */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">{COPY.versions}</h2>
          {versions.length === 0 ? (
            <p className="text-gray-600 text-sm">{COPY.noVersions}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left p-2 font-medium text-gray-700">{COPY.label}</th>
                    <th className="text-left p-2 font-medium text-gray-700">{COPY.createdAt}</th>
                    <th className="text-left p-2 font-medium text-gray-700">{COPY.active}</th>
                    <th className="text-left p-2 font-medium text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {versions.map((version) => (
                    <tr key={version.id} className="border-b border-gray-100">
                      <td className="p-2">{version.label}</td>
                      <td className="p-2 text-gray-600">
                        {new Date(version.createdAt).toLocaleString()}
                      </td>
                      <td className="p-2">
                        {version.isActive ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Active
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="p-2">
                        {!version.isActive && (
                          <button
                            onClick={() => handleSetActive(version.id)}
                            className="text-blue-600 hover:text-blue-800 text-sm underline"
                          >
                            {COPY.setActiveButton}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

