'use client'

import { useState, type FormEvent } from 'react'
import { useAuth } from 'react-oidc-context'
import { UPLOAD_CATEGORY_ITEMS_URL } from './api'

const MAX_FILE_BYTES = 1_000_000 // (1 MB) Lambda requests max out at around 6 MB, and the backend allows at most 1000 rows.

// Organization Boundary: uploadFileInput, uploadButton, itemList
export default function UploadItemsForm({
  categories,
  selectedCategory,
  onUploaded,
}: {
  categories: string[]
  selectedCategory?: string
  onUploaded?: () => void
}) {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [category, setCategory] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileInputKey, setFileInputKey] = useState(0) // changing it clears the file picker
  const [error, setError] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState<{ category: string; items: string[] } | null>(null)
  const [uploading, setUploading] = useState(false)

  const activeCategory = selectedCategory ?? category

  const upload = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setUploaded(null)

    if (!auth.isAuthenticated || username !== 'donazion' || !token) {
      setError('Unauthorized: only the donazion account can upload category items.')
      return
    }

    if (activeCategory === '') {
      setError('Choose a category.')
      return
    }
    if (!file) {
      setError('Choose a .csv file.')
      return
    }
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('file is not .csv')
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('The file is too large (1 MB at most).')
      return
    }

    setUploading(true)
    try {
      const response = await fetch(UPLOAD_CATEGORY_ITEMS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
        body: JSON.stringify({ category: activeCategory, fileName: file.name, csv: await file.text() }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error ?? `Request failed: ${response.status}`)
        return
      }

      setUploaded({ category: data.category, items: data.items })
      setFile(null)
      setFileInputKey((key) => key + 1)
      onUploaded?.()
    } catch (err) {
      console.error('Could not upload items:', err)
      setError('Could not reach the server. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <section style={{ marginTop: '8px' }}>
      <form onSubmit={upload} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {selectedCategory === undefined && (
          <div className="form-field">
            <label className="form-label" htmlFor="uploadCategory">Category</label>
            <select
              className="form-input"
              id="uploadCategory"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={uploading}
            >
              <option value="">Choose a category</option>
              {categories.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="form-field">
          <label className="form-label" htmlFor="uploadFile">Items file</label>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              key={fileInputKey}
              className="form-input"
              style={{ flex: 1, minWidth: '200px' }}
              id="uploadFile"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              disabled={uploading}
            />
            <button className="btn-primary" type="submit" disabled={uploading} style={{ whiteSpace: 'nowrap' }}>
              {uploading ? 'Uploading...' : 'Upload Items'}
            </button>
          </div>
        </div>
      </form>

      {error && <p className="alert-error" style={{ marginTop: '10px', marginBottom: 0 }} role="alert">{error}</p>}
      {uploaded && (
        <p className="alert-success" style={{ marginTop: '10px', marginBottom: 0 }} role="status">
          Uploaded {uploaded.items.length} item(s) to {uploaded.category}.
        </p>
      )}
    </section>
  )
}
