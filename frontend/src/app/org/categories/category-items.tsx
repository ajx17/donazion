'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from 'react-oidc-context'
import { EDIT_CATEGORY_ITEM_URL, LIST_ITEMS_URL, REMOVE_CATEGORY_ITEM_URL } from './api'

type Item = { id: number; name: string; lowPrice: number; highPrice: number }
type EditDraft = { id: number; name: string; lowPrice: string; highPrice: string }

// Organization Boundary: itemList for one category, with edit and remove controls
export default function CategoryItems({
  category,
  refreshKey = 0,
}: {
  category: string
  refreshKey?: number
}) {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [items, setItems] = useState<Item[] | null>(null) // null while loading
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<EditDraft | null>(null)
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const [saving, setSaving] = useState(false)

  // load this category's items when it is opened or refreshed
  useEffect(() => {
    setSelectedId(null)
    setEditing(null)
    setConfirmingRemove(false)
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
        if (data.items.length > 0) {
          const first = data.items[0] as Item
          setSelectedId(first.id)
          setEditing({
            id: first.id,
            name: first.name,
            lowPrice: String(first.lowPrice),
            highPrice: String(first.highPrice),
          })
        }
      } catch (err) {
        console.error('Could not load items:', err)
        setError('Could not load items. Please try again.')
      }
    }
    loadItems()
  }, [category, refreshKey])

  const selectItem = (item: Item) => {
    setSelectedId(item.id)
    setEditing({
      id: item.id,
      name: item.name,
      lowPrice: String(item.lowPrice),
      highPrice: String(item.highPrice),
    })
    setConfirmingRemove(false)
    setError(null)
  }

  const selectedItem = items?.find((i) => i.id === selectedId) ?? null

  const removeItem = async (item: Item) => {
    if (!auth.isAuthenticated || username !== 'donazion' || !token) {
      setError('Unauthorized: only the donazion account can remove category items.')
      return
    }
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
      setItems((current) => (current ?? []).filter((i) => i.id !== item.id))
      setSelectedId(null)
      setEditing(null)
      setConfirmingRemove(false)
    } catch (err) {
      console.error('Could not remove item:', err)
      setError('Could not reach the server. Please try again.')
    }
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
        body: JSON.stringify({
          itemId: String(editing.id),
          name,
          lowPrice: editing.lowPrice,
          highPrice: editing.highPrice,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error ?? `Request failed: ${response.status}`)
        return
      }
      const saved = { id: Number(data.itemId), name: data.name, lowPrice: data.lowPrice, highPrice: data.highPrice }
      setItems((current) =>
        (current ?? []).map((i) => (i.id === saved.id ? saved : i)).sort((a, b) => a.name.localeCompare(b.name))
      )
      setEditing({
        id: saved.id,
        name: saved.name,
        lowPrice: String(saved.lowPrice),
        highPrice: String(saved.highPrice),
      })
    } catch (err) {
      console.error('Could not edit item:', err)
      setError('Could not reach the server. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {error && <p className="alert-error" style={{ marginBottom: 0 }} role="alert">{error}</p>}

      {items === null ? (
        !error && <p className="card-text">Loading items...</p>
      ) : items.length === 0 ? (
        <p className="card-text">No items in {category}.</p>
      ) : (
        <table className="data-table" style={{ marginBottom: 0 }} aria-label={`Items in ${category}`}>
          <thead>
            <tr>
              <th>Item</th>
              <th>Low price</th>
              <th>High price</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item.id}
                className={selectedId === item.id ? 'row-selected' : undefined}
                style={{ cursor: 'pointer' }}
                onClick={() => selectItem(item)}
              >
                <td>{item.name}</td>
                <td>${item.lowPrice}</td>
                <td>${item.highPrice}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && selectedItem && (
        <form
          onSubmit={saveEdit}
          style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}
        >
          <div className="form-field" style={{ flex: 1, minWidth: '160px' }}>
            <label className="form-label" htmlFor="edit-item-name">Name</label>
            <input
              id="edit-item-name"
              className="form-input"
              aria-label="Item name"
              value={editing.name}
              maxLength={50}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="form-field" style={{ width: '100px' }}>
            <label className="form-label" htmlFor="edit-item-low">Low ($)</label>
            <input
              id="edit-item-low"
              className="form-input"
              aria-label="Low price"
              type="number"
              min={1}
              step={1}
              value={editing.lowPrice}
              onChange={(e) => setEditing({ ...editing, lowPrice: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="form-field" style={{ width: '100px' }}>
            <label className="form-label" htmlFor="edit-item-high">High ($)</label>
            <input
              id="edit-item-high"
              className="form-input"
              aria-label="High price"
              type="number"
              min={1}
              step={1}
              value={editing.highPrice}
              onChange={(e) => setEditing({ ...editing, highPrice: e.target.value })}
              disabled={saving}
            />
          </div>
          <button className="btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {selectedItem && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-danger-outline"
            onClick={() => setConfirmingRemove(true)}
          >
            Remove Item
          </button>

          {confirmingRemove && (
            <div className="confirm-banner">
              <span>Remove &ldquo;{selectedItem.name}&rdquo; from the catalog?</span>
              <button
                type="button"
                className="btn-danger-outline"
                style={{ padding: '4px 10px', fontSize: '0.85rem' }}
                onClick={() => void removeItem(selectedItem)}
              >
                Confirm
              </button>
              <button
                type="button"
                className="btn-outline"
                style={{ padding: '4px 10px', fontSize: '0.85rem' }}
                onClick={() => setConfirmingRemove(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
