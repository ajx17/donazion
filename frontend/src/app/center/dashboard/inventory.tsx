'use client'

import { useEffect, useState } from 'react'
import { instance } from '../../aws'

type InventoryItem = { boxItemID: number; itemId: number; name: string; category: string; value: number }
type InventoryPage = { items: InventoryItem[]; page: number; totalPages: number }

const PAGE_SIZE = 10

// DonationCenter Boundary: inventoryList, categoryFilter
export default function Inventory({ donationCenterId }: { donationCenterId: string }) {
  const [categories, setCategories] = useState<string[]>([])
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  // key ties a result to the request it answers, so an old response never shows under a new filter
  const [result, setResult] = useState<{ key: string; data?: InventoryPage; error?: string } | null>(null)

  const key = `${donationCenterId}|${category}|${page}`
  const loading = result?.key !== key
  const data = loading ? undefined : result?.data
  const error = loading ? undefined : result?.error

  useEffect(() => {
    instance.get<{ categories: string[] }>('/listCategories')
      .then((response) => setCategories(response.data.categories))
      .catch((err) => console.error('Could not load categories:', err))
  }, [])

  useEffect(() => {
    let cancelled = false
    instance.get<InventoryPage>('/listInventory', {
      params: { donationCenterId, page, pageSize: PAGE_SIZE, ...(category && { category }) },
    })
      .then((response) => {
        if (!cancelled) setResult({ key, data: response.data })
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Could not load inventory:', err)
        setResult({ key, error: err?.response?.data?.error ?? 'Could not load inventory.' })
      })
    return () => { cancelled = true }
  }, [donationCenterId, category, page, key])

  return (
    <section>
      <h3>Inventory</h3>
      <label htmlFor="inventoryCategory">Category</label>{' '}
      <select
        id="inventoryCategory"
        value={category}
        onChange={(e) => {
          setCategory(e.target.value)
          setPage(1)
        }}
      >
        <option value="">All categories</option>
        {categories.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>

      {loading ? (
        <p>Loading inventory...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : data && data.items.length === 0 ? (
        <p>No items {category ? `in ${category} ` : ''}yet.</p>
      ) : data && (
        <>
          <ul aria-label="Inventory">
            {data.items.map((item) => (
              <li key={item.boxItemID}>
                {item.name} ({item.category}): ${item.value}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>Previous</button>{' '}
          <span>Page {page} of {data.totalPages}</span>{' '}
          <button type="button" onClick={() => setPage((p) => p + 1)} disabled={page >= data.totalPages}>Next</button>
        </>
      )}
    </section>
  )
}
