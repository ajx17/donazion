'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from 'react-oidc-context'
import { ADD_CATEGORY_URL, LIST_CATEGORIES_URL, REMOVE_CATEGORY_URL } from './api'
import UploadItemsForm from './upload-items-form'
import CategoryItems from './category-items'


// Organization Boundary: categoryList, categoryNameInput, addCategoryButton
export default function CategoriesPage() {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [categories, setCategories] = useState<string[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [openCategory, setOpenCategory] = useState<string | null>(null)

  // Show the categories that already exist as soon as the page opens
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await fetch(LIST_CATEGORIES_URL)
        if (!response.ok) throw new Error(`Request failed: ${response.status}`)
        const data = await response.json()
        setCategories(data.categories)
      } catch (err) {
        console.error('Could not load categories:', err)
        setListError('Could not load categories. Please try refreshing the page.')
      } finally {
        setLoadingList(false)
      }
    }
    loadCategories()
  }, [])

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
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: token }),
        },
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

    const removeCategory = async (name: string) => {
      if (!window.confirm(`Remove the category "${name}" and all of its items?`)) return
      setError(null)
      setMessage(null)
      try {
        const response = await fetch(REMOVE_CATEGORY_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: token }),
          },
          body: JSON.stringify({ category: name }),
        })
        const data = await response.json()
        if (!response.ok) {
          setError(data.error ?? `Request failed: ${response.status}`)
          return
        }
        setCategories(data.categories)
        if (openCategory === name) setOpenCategory(null)
        setMessage(`Removed "${name}".`)
      } catch (err) {
        console.error('Could not remove category:', err)
        setError('Could not reach the server. Please try again.')
      }
    }

  if (auth.isLoading) {
    return <main><p>Loading...</p></main>
  }

  if (!auth.isAuthenticated) {
    return (
      <main>
        <h1>Categories</h1>
        <p>You must be logged in as donazion to manage categories.</p>
        <button type="button" onClick={() => auth.signinRedirect()}>Log In</button>
      </main>
    )
  }

  if (username !== 'donazion') {
    return (
      <main>
        <h1>Categories</h1>
        <p role="alert">Unauthorized: only the donazion account can manage categories.</p>
      </main>
    )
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

      {loadingList ? (
        <p>Loading categories...</p>
      ) : listError ? (
        <p role="alert">{listError}</p>
      ) : categories.length === 0 ? (
        <p>No categories yet. Add one above.</p>
      ) : (
        <ul aria-label="Categories">
          {categories.map((category) => (
            <li key={category}>
            {category}{' '}
            <button
              type="button"
              aria-expanded={openCategory === category}
              onClick={() => setOpenCategory(openCategory === category ? null : category)}
            >
              {openCategory === category ? 'Hide items' : 'Show items'}
            </button>{' '}
            <button type="button" aria-label={`Remove ${category}`} onClick={() => removeCategory(category)}>
              Remove
            </button>
            {openCategory === category && <CategoryItems category={category} />}
            </li>
          ))}
        </ul>
      )}

      <UploadItemsForm categories={categories} />
    </main>
  )
}
