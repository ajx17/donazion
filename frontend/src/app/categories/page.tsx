'use client'

import { useState, type FormEvent } from 'react'
import { ADD_CATEGORY_URL } from './api'

// Organization Boundary: categoryList, categoryNameInput, addCategoryButton
export default function CategoriesPage() {
  const [categories, setCategories] = useState<string[]>([])
  const [categoryName, setCategoryName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)

    const name = categoryName.trim()
    if (name === '') {
      setError('Category name is missing or empty.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(ADD_CATEGORY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: name }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error ?? `Request failed: ${response.status}`)
        return
      }

      setCategories(data.categories)
      setCategoryName('')
      setMessage(`Added "${name}".`)
    } catch (err) {
      console.error('Could not add category:', err)
      setError('Could not reach the server. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main>
      <h1>Categories</h1>

      <form onSubmit={addCategory}>
        <label htmlFor="categoryName">Category name</label>{' '}
        <input
          id="categoryName"
          value={categoryName}
          maxLength={32}
          onChange={(e) => setCategoryName(e.target.value)}
          disabled={submitting}
        />{' '}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add Category'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      {categories.length === 0 ? (
        <p>Add a category to see the full list.</p>
      ) : (
        <ul aria-label="Categories">
          {categories.map((category) => (
            <li key={category}>{category}</li>
          ))}
        </ul>
      )}
    </main>
  )
}
