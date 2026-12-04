'use client'

import { useState } from 'react'
import { DonationCenter } from './donationCenter'

const SEARCH_URL = 'https://4n4dvnhirb.execute-api.us-east-2.amazonaws.com/Initial/searchDonationCentersByWishlist'
const PAGE_SIZE = 5

type Props = {
    selectedCenter?: DonationCenter
    onSelect: (center: DonationCenter) => void
}

export default function SearchByWishlist({ selectedCenter, onSelect }: Props) {
    const [itemName, setItemName] = useState('')
    const [searchedFor, setSearchedFor] = useState('')   // the word the results are for, so Next/Previous keep using it
    const [results, setResults] = useState<DonationCenter[] | null>(null)   // null until the first search
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(0)
    const [error, setError] = useState<string | null>(null)

    const search = async (term: string, pageToLoad: number) => {
        setError(null)
        try {
            const params = new URLSearchParams({ itemName: term, page: String(pageToLoad), pageSize: String(PAGE_SIZE) })
            const response = await fetch(`${SEARCH_URL}?${params}`)
            const data = await response.json()
            if (!response.ok) {
                setError(data.error ?? 'Search failed')
                return
            }
            setSearchedFor(term)
            setResults(data.donationCenters)
            setPage(data.page)
            setTotalPages(data.totalPages)
        } catch (err) {
            console.error('Could not search donation centers:', err)
            setError('Could not search donation centers. Please try again.')
        }
    }

    return (
        <section>
            <h2>Search by Wishlist</h2>
            <form onSubmit={(e) => { e.preventDefault(); search(itemName.trim(), 1) }}>
                <label>
                    Item{' '}
                    <input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Sofa" />
                </label>
                <button type="submit" disabled={itemName.trim() === ''}>Search</button>
            </form>

            {error && <p role="alert">{error}</p>}

            {results?.length === 0 && <p>No donation centers have {searchedFor} on their wishlist.</p>}

            {results && results.length > 0 && (
                <>
                    <ul>
                        {results.map(center => (
                            <li key={center.donationCenterId} style={{ marginBottom: '12px' }}>
                                <button
                                    type="button"
                                    aria-pressed={selectedCenter?.donationCenterId === center.donationCenterId}
                                    onClick={() => onSelect(center)}
                                    style={{
                                        backgroundColor:
                                            selectedCenter?.donationCenterId === center.donationCenterId ? '#8ce0ff' : 'transparent',
                                    }}
                                >
                                    Center Name: {center.name} - Address: {center.streetAddress}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <button type="button" onClick={() => search(searchedFor, page - 1)} disabled={page <= 1}>Previous</button>
                    <span> Page {page} of {totalPages} </span>
                    <button type="button" onClick={() => search(searchedFor, page + 1)} disabled={page >= totalPages}>Next</button>
                </>
            )}
        </section>
    )
}
