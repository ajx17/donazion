'use client'

import { useState } from 'react'
import axios from 'axios'
import { instance } from '../aws'
import { boxItem } from './boxItem'

export type Receipt = {
  boxID: number
  name: string
  streetAddress: string
  completedOn: string
  items: { boxItemID: number; name: string; category: string; value: number }[]
  total: number
}

// Donor Boundary: completeDonationButton, receipt
export default function CompleteDonation({ donationCenterId, boxItems, onCompleted, onReceipt }: {
  donationCenterId: number
  boxItems: boxItem[]
  onCompleted: () => void
  onReceipt?: (receipt: Receipt | null) => void
}) {
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [completing, setCompleting] = useState(false)

  const complete = async () => {
    setError(null)
    if (boxItems.length === 0) {
      setError('Box is empty')
      return
    }

    setCompleting(true)
    try {
      const response = await instance.post<Receipt>('/completeBoxDonation', {
        donationCenterId,
        items: boxItems.map((entry) => ({ itemId: entry.itemId, value: entry.price })),
      })
      setReceipt(response.data)
      onReceipt?.(response.data)
      onCompleted()
    } catch (err) {
      // axios throws on 400/500 too, the server's message is in err.response.data
      if (axios.isAxiosError(err) && err.response?.data?.error) {
        setError(err.response.data.error)
      } else {
        console.error('Could not complete donation:', err)
        setError('Could not reach the server. Please try again.')
      }
    } finally {
      setCompleting(false)
    }
  }

  if (receipt) {
    const formattedDate = new Date(receipt.completedOn).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    return (
      <section id="receipt" className="card" style={{ marginTop: '20px' }}>
        <h2 className="section-title" style={{ marginBottom: '12px' }}>Donazion – Donation Receipt</h2>
        <p className="card-text" style={{ marginBottom: '4px' }}>Date: {formattedDate}</p>
        <p className="card-text" style={{ marginBottom: '16px' }}>
          Donated to: {receipt.name}, {receipt.streetAddress}
        </p>
        <table className="data-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Fair market value</th>
            </tr>
          </thead>
          <tbody>
            {receipt.items.map((item) => (
              <tr key={item.boxItemID}>
                <td>{item.name}</td>
                <td>${item.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ color: 'var(--navy)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '16px' }}>
          Total: ${receipt.total}
        </p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="button" className="btn-outline" onClick={() => window.print()}>
            Print receipt
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setReceipt(null)
              onReceipt?.(null)
            }}
          >
            Start a new box
          </button>
        </div>
      </section>
    )
  }

  return (
    <div id="complete-donation">
      <button
        type="button"
        className="btn-primary"
        onClick={complete}
        disabled={completing || boxItems.length === 0}
      >
        {completing ? 'Completing...' : 'Complete Donation'}
      </button>
      {error && <p className="alert-error" style={{ marginTop: '12px' }} role="alert">{error}</p>}
    </div>
  )
}
