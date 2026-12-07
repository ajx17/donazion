'use client'

import { useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { instance } from '../../aws'

type Location = {
  donationCenterID: number
  name: string
  streetAddress: string
  totalItemCount: number
  totalInventoryValue: number
}
type LocationsPage = { donationCenters: Location[]; page: number; totalPages: number }

const PAGE_SIZE = 5

// Organization Boundary: donationCenterList
export default function DonationCenters() {
  const auth = useAuth()
  const token = auth.user?.id_token
  const username = auth.user?.profile['cognito:username'] as string | undefined
  const [page, setPage] = useState(1)
  // page ties a result to the request it answers, so an old response never shows on a new page
  const [result, setResult] = useState<{ page: number; data?: LocationsPage; error?: string } | null>(null)

  const loading = result?.page !== page
  const data = loading ? undefined : result?.data
  const error = loading ? undefined : result?.error

  useEffect(() => {
    if (!auth.isAuthenticated || !token || username !== 'donazion') return

    let cancelled = false
    instance.get<LocationsPage>('/listLocations', {
      params: { page, pageSize: PAGE_SIZE },
      headers: { Authorization: token },
    })
      .then((response) => {
        if (!cancelled) setResult({ page, data: response.data })
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Could not load donation centers:', err)
        setResult({ page, error: err?.response?.data?.error ?? 'Could not load donation centers.' })
      })
    return () => { cancelled = true }
  }, [page, auth.isAuthenticated, token, username])

  if (auth.isLoading) {
    return (
      <section>
        <h2 className="section-title">Donation Centers</h2>
        <div className="card">Loading...</div>
      </section>
    )
  }

  if (!auth.isAuthenticated) {
    return (
      <section>
        <h2 className="section-title">Donation Centers</h2>
        <div className="card">You must be logged in as donazion to view donation centers.</div>
      </section>
    )
  }

  if (username !== 'donazion') {
    return (
      <section>
        <h2 className="section-title">Donation Centers</h2>
        <div className="card">
          <p className="alert-error" role="alert">Unauthorized: only the donazion account can access this page.</p>
        </div>
      </section>
    )
  }

  return (
    <section>
      <h2 className="section-title">Donation Centers</h2>
      <div className="card">
        {loading ? (
          <p>Loading donation centers...</p>
        ) : error ? (
          <p className="alert-error" role="alert">{error}</p>
        ) : data && data.donationCenters.length === 0 ? (
          <p>No donation centers yet.</p>
        ) : data && (
          <>
            <table className="data-table" aria-label="Donation centers">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Total items</th>
                  <th>Total inventory value</th>
                </tr>
              </thead>
              <tbody>
                {data.donationCenters.map((center) => (
                  <tr key={center.donationCenterID}>
                    <td>{center.name}</td>
                    <td>{center.totalItemCount}</td>
                    <td>${center.totalInventoryValue.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pagination">
              <button
                className="btn-outline"
                type="button"
                onClick={() => setPage((p) => p - 1)}
                disabled={page <= 1}
              >
                ‹ Prev
              </button>
              <span className="pagination-info">Page {page} of {data.totalPages}</span>
              <button
                className="btn-outline"
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= data.totalPages}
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
