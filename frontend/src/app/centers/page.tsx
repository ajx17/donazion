'use client'

import { DonationCenter } from "./donationCenter"
import { useState, useEffect } from 'react'
import DonationCenterMap from './donationCenterMap'

const SEARCH_URL = 'https://4n4dvnhirb.execute-api.us-east-2.amazonaws.com/Initial/searchDonationCentersByWishlist'
const PAGE_SIZE = 5

export default function DonationCentersPage() {
    const [centers, setCenters] = useState<DonationCenter[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [startPage, setStartPage] = useState(0)
    const [selectedCenter, setSelectedCenter] = useState<DonationCenter>()

    // Map zip state
    const [zipInput, setZipInput] = useState('')
    const [externalZip, setExternalZip] = useState<{ zip: string; seq: number } | undefined>(undefined)

    // Wishlist search state
    const [itemName, setItemName] = useState('')
    const [searchedFor, setSearchedFor] = useState('')
    const [searchResults, setSearchResults] = useState<DonationCenter[] | null>(null)
    const [searchPage, setSearchPage] = useState(1)
    const [searchTotalPages, setSearchTotalPages] = useState(0)
    const [searchError, setSearchError] = useState<string | null>(null)

    useEffect(() => {
        const loadCenters = async () => {
            try {
                setLoading(true)
                setError(null)
                const response = await fetch('https://4n4dvnhirb.execute-api.us-east-2.amazonaws.com/Initial/listDonationCenters')

                if (!response.ok) {
                    throw new Error(`Request failed: ${response.status}`)
                }

                const data = await response.json()
                setCenters(data.donationCenters)
            } catch (err) {
                console.error('Could not load donation centers:', err)
                setError('Could not load donation centers. Please try refreshing the page.')
            } finally {
                setLoading(false)
            }
        }

        loadCenters()
    }, [])

    const searchWishlist = async (term: string, pageToLoad: number) => {
        setSearchError(null)
        try {
            const params = new URLSearchParams({
                itemName: term,
                page: String(pageToLoad),
                pageSize: String(PAGE_SIZE),
            })
            const response = await fetch(`${SEARCH_URL}?${params}`)
            const data = await response.json()
            if (!response.ok) {
                setSearchError(data.error ?? 'Search failed')
                return
            }
            setSearchedFor(term)
            setSearchResults(data.donationCenters)
            setSearchPage(data.page)
            setSearchTotalPages(data.totalPages)
        } catch (err) {
            console.error('Could not search donation centers:', err)
            setSearchError('Could not search donation centers. Please try again.')
        }
    }

    const showAllCenters = () => {
        setSearchResults(null)
        setSearchError(null)
        setSearchedFor('')
        setStartPage(0)
    }

    const isSearching = searchResults !== null
    const allTotalPages = Math.max(1, Math.ceil(centers.length / PAGE_SIZE))
    const currentPage = isSearching ? searchPage : Math.floor(startPage / PAGE_SIZE) + 1
    const totalPages = isSearching ? Math.max(1, searchTotalPages) : allTotalPages
    const visibleCenters = isSearching ? searchResults : centers.slice(startPage, startPage + PAGE_SIZE)

    const previousPage = () => {
        if (isSearching) {
            if (searchPage > 1) void searchWishlist(searchedFor, searchPage - 1)
        } else {
            setStartPage(Math.max(0, startPage - PAGE_SIZE))
        }
    }

    const nextPage = () => {
        if (isSearching) {
            if (searchPage < searchTotalPages) void searchWishlist(searchedFor, searchPage + 1)
        } else if (startPage + PAGE_SIZE < centers.length) {
            setStartPage(startPage + PAGE_SIZE)
        }
    }

    return (
        <div className="page-shell">
            <main className="page-container">
                <h1 className="page-title">Find Donation Centers</h1>

                <section className="card-grid">
                    <div className="card" style={{ justifyContent: 'flex-start', gap: '12px' }}>
                        <h2 className="card-title" style={{ marginBottom: 0 }}>All centers</h2>
                        <div>
                            <button type="button" className="btn-outline" onClick={showAllCenters}>
                                List All Centers
                            </button>
                        </div>
                    </div>

                    <div className="card" style={{ justifyContent: 'flex-start', gap: '12px' }}>
                        <h2 className="card-title" style={{ marginBottom: 0 }}>Map by zip code</h2>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault()
                                setExternalZip((prev) => ({ zip: zipInput, seq: (prev?.seq ?? 0) + 1 }))
                            }}
                            style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
                        >
                            <input
                                id="map-zip"
                                className="form-input"
                                type="text"
                                inputMode="numeric"
                                value={zipInput}
                                onChange={(e) => setZipInput(e.target.value)}
                                placeholder="01609"
                                aria-label="ZIP code"
                            />
                            <button type="submit" className="btn-primary" style={{ whiteSpace: 'nowrap' }}>
                                Show Map
                            </button>
                        </form>
                    </div>

                    <div className="card" style={{ justifyContent: 'flex-start', gap: '12px' }}>
                        <h2 className="card-title" style={{ marginBottom: 0 }}>Search by wish list</h2>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault()
                                if (itemName.trim()) void searchWishlist(itemName.trim(), 1)
                            }}
                            style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
                        >
                            <input
                                className="form-input"
                                value={itemName}
                                onChange={(e) => setItemName(e.target.value)}
                                placeholder="e.g. Sofa"
                                aria-label="Search item"
                            />
                            <button
                                type="submit"
                                className="btn-primary"
                                style={{ whiteSpace: 'nowrap' }}
                                disabled={itemName.trim() === ''}
                            >
                                Search
                            </button>
                        </form>
                    </div>
                </section>

                <div className="box-layout">
                    <section className="card" style={{ minHeight: '420px' }}>
                        {(error || searchError) && (
                            <p className="alert-error" role="alert">{searchError ?? error}</p>
                        )}

                        {loading ? (
                            <p className="card-text">Loading donation centers...</p>
                        ) : isSearching && visibleCenters.length === 0 ? (
                            <p className="card-text">No donation centers have {searchedFor} on their wishlist.</p>
                        ) : visibleCenters.length === 0 ? (
                            <p className="card-text">No donation centers have registered yet.</p>
                        ) : (
                            <table className="data-table" aria-label="Donation centers">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Street address</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleCenters.map((center) => (
                                        <tr
                                            key={center.donationCenterId}
                                            className={selectedCenter?.donationCenterId === center.donationCenterId ? 'row-selected' : undefined}
                                            style={{ cursor: 'pointer' }}
                                            onClick={() => setSelectedCenter(center)}
                                        >
                                            <td>{center.name}</td>
                                            <td>{center.streetAddress}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginTop: 'auto' }}>
                            <div className="pagination">
                                <button
                                    type="button"
                                    className="btn-outline"
                                    onClick={previousPage}
                                    disabled={currentPage <= 1}
                                >
                                    ‹ Prev
                                </button>
                                <span className="pagination-info">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <button
                                    type="button"
                                    className="btn-outline"
                                    onClick={nextPage}
                                    disabled={currentPage >= totalPages}
                                >
                                    Next ›
                                </button>
                            </div>

                            <button
                                type="button"
                                className="btn-primary"
                                disabled={!selectedCenter}
                                onClick={() => {
                                    if (!selectedCenter) return
                                    sessionStorage.setItem('selectedCenter', JSON.stringify(selectedCenter))
                                    window.location.href = "/box"
                                }}
                            >
                                {selectedCenter ? `Prepare Box for ${selectedCenter.name}` : "Prepare Box"}
                            </button>
                        </div>
                    </section>

                    <section className="card" style={{ padding: '14px' }}>
                        <DonationCenterMap
                            centers={visibleCenters}
                            externalZip={externalZip}
                            hideZipForm
                        />
                    </section>
                </div>
            </main>
        </div>
    )
}
