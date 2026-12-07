'use client'

import { useState, type FormEvent } from 'react'
import { useAuth } from 'react-oidc-context'
import { UPLOAD_CATEGORY_ITEMS_URL } from './api'

const MAX_FILE_BYTES = 1_000_000 // (1 MB) Lambda requests max out at around 6 MB, and the backend allows at most 1000 rows.

// Organization Boundary: uploadFileInput, uploadButton, itemList
export default function UploadItemsForm({ categories }: { categories: string[] }) {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [category, setCategory] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileInputKey, setFileInputKey] = useState(0) // changing it clears the file picker
  const [error, setError] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState<{ category: string; items: string[] } | null>(null)
  const [uploading, setUploading] = useState(false)

  const upload = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setUploaded(null)

    if (!auth.isAuthenticated || username !== 'donazion' || !token) {
      setError('Unauthorized: only the donazion account can upload category items.')
      return
    }

    if (category === '') {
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
        body: JSON.stringify({ category, fileName: file.name, csv: await file.text() }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error ?? `Request failed: ${response.status}`)
        return
      }

      setUploaded({ category: data.category, items: data.items })
      setFile(null)
      setFileInputKey((key) => key + 1)
    } catch (err) {
      console.error('Could not upload items:', err)
      setError('Could not reach the server. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <section>
      <h2>Upload Category Items</h2>
      <p>
        CSV with the header <code>name,lowPrice,highPrice</code>, one item per line, for
        example <code>Couch,50,200</code>.
      </p>

      <form onSubmit={upload}>
        <label htmlFor="uploadCategory">Category</label>{' '}
        <select
          id="uploadCategory"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          disabled={uploading}
        >
          <option value="">Choose a category</option>
          {categories.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>{' '}
        <label htmlFor="uploadFile">CSV file</label>{' '}
        <input
          key={fileInputKey}
          id="uploadFile"
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          disabled={uploading}
        />{' '}
        <button type="submit" disabled={uploading}>
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {uploaded && (
        <>
          <p role="status">
            Added {uploaded.items.length} item{uploaded.items.length === 1 ? '' : 's'} to {uploaded.category}:
          </p>
          <ul aria-label="Uploaded items">
            {uploaded.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
