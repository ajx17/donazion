'use client'

import { DonationCenter } from "./donationCenter"
import { useState, useEffect } from 'react'

export default function DonationCentersPage() {

    const [centers, setCenters] = useState<DonationCenter[]>([])

    const [startPage, setStartPage] = useState(0)
    const pageSize = 5
    const visibleCenters = centers.slice(startPage, startPage + pageSize)


    useEffect(() => {
        const loadCenters = async () => {
            try {
                const response = await fetch('https://4n4dvnhirb.execute-api.us-east-2.amazonaws.com/Initial/listDonationCenters')

                if (!response.ok) {
                    throw new Error(`Request failed: ${response.status}`)
                }

                const data = await response.json()

                setCenters(data.donationCenters)
            } catch (error) {
                console.error('Could not load donation centers:', error)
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
        
            {/* display the centers array with centerName / itemCount / inventoryValue */}

            {/* future implementation of key={centers.centerID} for searching or filtering */}
            
        {centers.length === 0 ? (
            <p>No donation centers have registered yet.</p>
            ) : (
            <ul>{visibleCenters.map(center => (<li key={center.centerName} style={{ marginBottom: '12px' }}> Center Name: {center.centerName} - Item Count: {center.itemCount} items - Inventory Value: ${center.inventoryValue} </li>))}</ul> 
            )
            }    

        <button type="button" className="button mt-3" onClick={previousPage}disabled={startPage === 0}>Previous</button>
        <button type="button" className="button mt-3" onClick={nextPage}disabled={startPage + pageSize >= centers.length}>Next</button>
    </main>
  )
}