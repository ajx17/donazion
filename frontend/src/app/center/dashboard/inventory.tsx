'use client'

import { useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { instance } from '../../aws'

type InventoryItem = { boxItemID: number; itemId: number; name: string; category: string; value: number }
type InventoryPage = { items: InventoryItem[]; page: number; totalPages: number }

const PAGE_SIZE = 4

// DonationCenter Boundary: inventoryList, categoryFilter
export default function Inventory({ donationCenterId }: { donationCenterId: string }) {
  const auth = useAuth()
  const token = auth.user?.id_token
  const [categories, setCategories] = useState<string[]>([])
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  // key ties a result to the request it answers, so an old response never shows under a new filter
  const [result, setResult] = useState<{ key: string; data?: InventoryPage; error?: string } | null>(null)
  const [lastData, setLastData] = useState<InventoryPage | undefined>(undefined)

  const key = `${donationCenterId}|${category}|${page}`
  const loading = result?.key !== key
  const data = (loading ? undefined : result?.data) ?? lastData
  const error = loading ? undefined : result?.error

  useEffect(() => {
    instance.get<{ categories: string[] }>('/listCategories')
      .then((response) => setCategories(response.data.categories))
      .catch((err) => console.error('Could not load categories:', err))
  }, [])

  useEffect(() => {
    if (!auth.isAuthenticated || !token) return

    let cancelled = false
    instance.get<InventoryPage>('/listInventory', {
      params: { donationCenterId, page, pageSize: PAGE_SIZE, ...(category && { category }) },
      headers: { Authorization: token },
    })
      .then((response) => {
        if (!cancelled) {
          setResult({ key, data: response.data })
          setLastData(response.data)
        }
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Could not load inventory:', err)
        setResult({ key, error: err?.response?.data?.error ?? 'Could not load inventory.' })
      })
    return () => { cancelled = true }
  }, [donationCenterId, category, page, key, auth.isAuthenticated, token])

  return (
    <section>
      <h2 className="section-title">Inventory</h2>
      <div className="card" style={{ minHeight: '360px' }}>
        <div className="form-field" style={{ maxWidth: '240px', marginBottom: '16px' }}>
          <label className="form-label" htmlFor="inventoryCategory">Category</label>
          <select
            className="form-input"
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
        </div>

        {!data && loading ? (
          <p>Loading inventory...</p>
        ) : error ? (
          <p className="alert-error" role="alert">{error}</p>
        ) : data && data.items.length === 0 ? (
          <p>No items {category ? `in ${category} ` : ''}yet.</p>
        ) : data && (
          <>
            <table className="data-table" aria-label="Inventory">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.boxItemID}>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>${item.value.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button
                className="btn-outline"
                type="button"
                onClick={() => setPage((p) => p - 1)}
                disabled={loading || page <= 1}
              >
                ‹ Prev
              </button>
              <span className="pagination-info">Page {page} of {data.totalPages}</span>
              <button
                className="btn-outline"
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={loading || page >= data.totalPages}
              >
                Next ›
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
