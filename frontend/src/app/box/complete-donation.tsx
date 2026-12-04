'use client'

import { useState } from 'react'
import axios from 'axios'
import { instance } from '../aws'
import { boxItem } from './boxItem'

type Receipt = {
  boxID: number
  name: string
  streetAddress: string
  completedOn: string
  items: { boxItemID: number; name: string; category: string; value: number }[]
  total: number
}

// Donor Boundary: completeDonationButton, receipt
export default function CompleteDonation({ donationCenterId, boxItems, onCompleted }: {
  donationCenterId: number
  boxItems: boxItem[]
  onCompleted: () => void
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
    return (
      <section id="receipt">
        <h2>Donation Receipt</h2>
        <p>Box #{receipt.boxID} donated to {receipt.name}, {receipt.streetAddress}</p>
        <p>Completed {new Date(receipt.completedOn).toLocaleString()}</p>
        <ul>
          {receipt.items.map((item) => (
            <li key={item.boxItemID}>
              {item.name} ({item.category}): ${item.value}
            </li>
          ))}
        </ul>
        <p>Total value: ${receipt.total}</p>
        <button type="button" onClick={() => window.print()}>Print receipt</button>{' '}
        <button type="button" onClick={() => setReceipt(null)}>Start a new box</button>
      </section>
    )
  }

  return (
    <div id="complete-donation">
      <button type="button" onClick={complete} disabled={completing || boxItems.length === 0}>
        {completing ? 'Completing...' : 'Complete Donation'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
