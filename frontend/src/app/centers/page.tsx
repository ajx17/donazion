'use client'
import SearchByWishlist from './searchByWishlist'

import { DonationCenter } from "./donationCenter"
import { useState, useEffect } from 'react'
import DonationCenterMap from './donationCenterMap'

export default function DonationCentersPage() {

    const [centers, setCenters] = useState<DonationCenter[]>([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [startPage, setStartPage] = useState(0)
    const pageSize = 5
    const visibleCenters = centers.slice(startPage, startPage + pageSize)
    const [selectedCenter, setSelectedCenter] = useState<DonationCenter>()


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
            } catch (error) {
                console.error('Could not load donation centers:', error)
                setError('Could not load donation centers. Please try refreshing the page.')
            } finally {
                setLoading(false)
            }
            
        }

        loadCenters()
    }, [])
    const previousPage = () => 
    {
        setStartPage(Math.max(0, startPage - pageSize))
    }

    const nextPage = () => 
    {
        if (startPage + pageSize < centers.length) 
        {
            setStartPage(startPage + pageSize)
        }
    }

  return (
    <main>
        <h1>Find Donation Centers</h1>
        <DonationCenterMap centers={centers}/>
        
            {/* display the centers array with centerName / itemCount / inventoryValue */}

            {/* future implementation of key={centers.centerID} for searching or filtering */}
            <SearchByWishlist selectedCenter={selectedCenter} onSelect={setSelectedCenter} />

<h2>All Donation Centers</h2>
        {loading? (
            <p>Loading donation centers...</p>
        ) : error ? (
            <p role="alert">{error}</p>
        ) : centers.length === 0 ? (
            <p>No donation centers have registered yet.</p>
            ) : (
        <ul>
            {visibleCenters.map(center => (
                <li
                    key={center.donationCenterId}
                    onClick={() => setSelectedCenter(center)}
                    style={{
                        marginBottom: '12px',
                        backgroundColor:
                            selectedCenter?.donationCenterId === center.donationCenterId
                                ? '#8ce0ff'
                                : 'transparent',
                     }}
                >
                Center Name: {center.name} - Address: {center.streetAddress}
                </li>
            ))}
        </ul>
        )}    

        <button type="button" className="button mt-3" onClick={previousPage}disabled={startPage === 0}>Previous</button>
        <button type="button" className="button mt-3" onClick={nextPage}disabled={startPage + pageSize >= centers.length}>Next</button>
        <br></br>
        <button
            type="button"
            disabled={!selectedCenter}
            onClick={() => {
                if (!selectedCenter) return
                sessionStorage.setItem('selectedCenter', JSON.stringify(selectedCenter))
                window.location.href = "/box"
            }}
        >
            {selectedCenter ? "Prepare Box for " + selectedCenter.name : "Prepare Box"}
        </button>
    </main>
  )
}