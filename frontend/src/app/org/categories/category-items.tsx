'use client'

import { useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { LIST_ITEMS_URL, REMOVE_CATEGORY_ITEM_URL } from './api'

type Item = { id: number; name: string; lowPrice: number; highPrice: number }

// Organization Boundary: itemList for one category, with a removeItemButton on each item (Remove Category Item)
export default function CategoryItems({ category }: { category: string }) {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [items, setItems] = useState<Item[] | null>(null) // null while loading
  const [error, setError] = useState<string | null>(null)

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
              {item.name} (${item.lowPrice} to ${item.highPrice}){' '}
              <button type="button" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}