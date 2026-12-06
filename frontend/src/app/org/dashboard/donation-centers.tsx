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

  if (auth.isAuthenticated && username !== 'donazion') {
    return (
      <section>
        <h2>Donation Centers</h2>
        <p role="alert">Unauthorized: only the donazion account can access this page.</p>
      </section>
    )
  }

  return (
    <section>
      <h2>Donation Centers</h2>
      {loading ? (
        <p>Loading donation centers...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : data && data.donationCenters.length === 0 ? (
        <p>No donation centers yet.</p>
      ) : data && (
        <>
          <ul aria-label="Donation centers">
            {data.donationCenters.map((center) => (
              <li key={center.donationCenterID}>
                {center.name}, {center.streetAddress}: {center.totalItemCount} items, ${center.totalInventoryValue.toFixed(2)}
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
