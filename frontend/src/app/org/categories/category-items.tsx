'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from 'react-oidc-context'
import { EDIT_CATEGORY_ITEM_URL, LIST_ITEMS_URL, REMOVE_CATEGORY_ITEM_URL } from './api'

type Item = { id: number; name: string; lowPrice: number; highPrice: number }

// Organization Boundary: itemList for one category, with an editItemButton (Edit Category Item) and a removeItemButton (Remove Category Item) on each item
export default function CategoryItems({ category }: { category: string }) {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [items, setItems] = useState<Item[] | null>(null) // null while loading
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id: number; name: string; lowPrice: string; highPrice: string } | null>(null)
  const [saving, setSaving] = useState(false)

  // load this categorys items when it is opened
  useEffect(() => {
    const loadItems = async () => {
      try {
        const response = await fetch(LIST_ITEMS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category }),
        })
        const data = await response.json()
        if (!response.ok) {
          setError(data.error ?? `Request failed: ${response.status}`)
          return
        }
        setItems(data.items)
      } catch (err) {
        console.error('Could not load items:', err)
        setError('Could not load items. Please try again.')
      }
    }
    loadItems()
  }, [category])

  const removeItem = async (item: Item) => {
    if (!auth.isAuthenticated || username !== 'donazion' || !token) {
      setError('Unauthorized: only the donazion account can remove category items.')
      return
    }
    if (!window.confirm(`Remove "${item.name}" from the catalog?`)) return
    setError(null)
    try {
      const response = await fetch(REMOVE_CATEGORY_ITEM_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
        body: JSON.stringify({ itemId: String(item.id) }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error ?? `Request failed: ${response.status}`)
        return
      }
      // the item is only marked inactive in the database, so here we just take it off the list
      setItems((current) => (current ?? []).filter((i) => i.id !== item.id))
    } catch (err) {
      console.error('Could not remove item:', err)
      setError('Could not reach the server. Please try again.')
    }
  }

  const startEdit = (item: Item) => {
    setError(null)
    setEditing({ id: item.id, name: item.name, lowPrice: String(item.lowPrice), highPrice: String(item.highPrice) })
  }

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    if (!auth.isAuthenticated || username !== 'donazion' || !token) {
      setError('Unauthorized: only the donazion account can edit category items.')
      return
    }
    const name = editing.name.trim()
    if (name === '') {
      setError('Item name is required')
      return
    }
    setError(null)
    setSaving(true)
    try {
      const response = await fetch(EDIT_CATEGORY_ITEM_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token,
        },
        body: JSON.stringify({ itemId: String(editing.id), name, lowPrice: editing.lowPrice, highPrice: editing.highPrice }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error ?? `Request failed: ${response.status}`)
        return
      }
      // swap in the saved values, keeping the list sorted by name
      const saved = { id: Number(data.itemId), name: data.name, lowPrice: data.lowPrice, highPrice: data.highPrice }
      setItems((current) =>
        (current ?? []).map((i) => (i.id === saved.id ? saved : i)).sort((a, b) => a.name.localeCompare(b.name))
      )
      setEditing(null)
    } catch (err) {
      console.error('Could not edit item:', err)
      setError('Could not reach the server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      {error && <p role="alert">{error}</p>}
      {items === null ? (
        !error && <p>Loading items...</p>
      ) : items.length === 0 ? (
        <p>No items in {category}.</p>
      ) : (
        <ul aria-label={`Items in ${category}`}>
          {items.map((item) => (
            <li key={item.id}>
              {editing?.id === item.id ? (
                <form onSubmit={saveEdit}>
                  <input
                    aria-label="Item name"
                    value={editing.name}
                    maxLength={50}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    disabled={saving}
                  />{' '}
                  $<input
                    aria-label="Low price"
                    type="number"
                    min={1}
                    step={1}
                    value={editing.lowPrice}
                    onChange={(e) => setEditing({ ...editing, lowPrice: e.target.value })}
                    disabled={saving}
                  />{' '}
                  to $<input
                    aria-label="High price"
                    type="number"
                    min={1}
                    step={1}
                    value={editing.highPrice}
                    onChange={(e) => setEditing({ ...editing, highPrice: e.target.value })}
                    disabled={saving}
                  />{' '}
                  <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>{' '}
                  <button type="button" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
                </form>
              ) : (
                <>
                  {item.name} (${item.lowPrice} to ${item.highPrice}){' '}
                  <button type="button" aria-label={`Edit ${item.name}`} onClick={() => startEdit(item)}>
                    Edit
                  </button>{' '}
                  <button type="button" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item)}>
                    Remove
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}