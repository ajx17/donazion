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
  const [refreshKey, setRefreshKey] = useState(0)

  // Show the categories that already exist as soon as the page opens
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const response = await fetch(LIST_CATEGORIES_URL)
        if (!response.ok) throw new Error(`Request failed: ${response.status}`)
        const data = await response.json()
        setCategories(data.categories)
        if (data.categories.length > 0) {
          setOpenCategory((prev) => prev ?? data.categories[0])
        }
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
      setOpenCategory(name)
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
      if (openCategory === name) {
        setOpenCategory(data.categories[0] ?? null)
      }
      setMessage(`Removed "${name}".`)
    } catch (err) {
      console.error('Could not remove category:', err)
      setError('Could not reach the server. Please try again.')
    }
  }

  if (auth.isLoading) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">Loading...</section>
        </main>
      </div>
    )
  }

  if (!auth.isAuthenticated) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <h1 className="page-title" style={{ marginBottom: '12px' }}>Categories</h1>
            <p className="card-text">You must be logged in as donazion to manage categories.</p>
            <div>
              <button className="btn-primary" type="button" onClick={() => auth.signinRedirect()}>
                Log In
              </button>
            </div>
          </section>
        </main>
      </div>
    )
  }

  if (username !== 'donazion') {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <h1 className="page-title" style={{ marginBottom: '12px' }}>Categories</h1>
            <p className="alert-error" role="alert">
              Unauthorized: only the donazion account can manage categories.
            </p>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="page-shell">
      <main className="page-container">
        <h1 className="page-title">Categories</h1>

        <div className="categories-layout">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: '12px' }}>Categories</h2>

            {loadingList ? (
              <p className="card-text">Loading categories...</p>
            ) : listError ? (
              <p className="alert-error" role="alert">{listError}</p>
            ) : categories.length === 0 ? (
              <p className="card-text">No categories yet. Add one below.</p>
            ) : (
              <ul className="category-list" aria-label="Categories">
                {categories.map((category) => (
                  <li key={category}>
                    <button
                      type="button"
                      className={`category-list-item${openCategory === category ? ' selected' : ''}`}
                      onClick={() => setOpenCategory(category)}
                    >
                      {category}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={addCategory} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="form-field">
                <label className="form-label" htmlFor="categoryName">New category name</label>
                <input
                  id="categoryName"
                  className="form-input"
                  value={categoryName}
                  maxLength={32}
                  onChange={(e) => setCategoryName(e.target.value)}
                  disabled={submitting}
                />
              </div>
              <button className="btn-primary" type="submit" disabled={submitting}>
                {submitting ? 'Adding...' : 'Add Category'}
              </button>
              <button
                type="button"
                className="btn-danger-outline"
                disabled={!openCategory}
                onClick={() => openCategory && void removeCategory(openCategory)}
              >
                Remove Category
              </button>
            </form>

            {error && <p className="alert-error" style={{ marginTop: '12px', marginBottom: 0 }} role="alert">{error}</p>}
            {message && <p className="alert-success" style={{ marginTop: '12px', marginBottom: 0 }} role="status">{message}</p>}
          </section>

          <section className="card" style={{ gap: '16px' }}>
            {openCategory ? (
              <>
                <h2 className="card-title" style={{ marginBottom: 0 }}>
                  Items in: {openCategory}
                </h2>
                <CategoryItems category={openCategory} refreshKey={refreshKey} />
                <UploadItemsForm
                  categories={categories}
                  selectedCategory={openCategory}
                  onUploaded={() => setRefreshKey((k) => k + 1)}
                />
              </>
            ) : (
              <p className="card-text">Select a category on the left to view and manage its items.</p>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
