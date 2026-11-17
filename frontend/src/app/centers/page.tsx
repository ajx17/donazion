'use client'

import { DonationCenter } from "./donationCenter"
import { useState } from 'react'

export default function DonationCentersPage() {

    // DonationCenter array to pass Model values
    const centers : DonationCenter[] = []

    // Initialize with test Centers
    centers.push(new DonationCenter("Nick Furry Center", 1, 100))
    centers.push(new DonationCenter("Peter Sigma Center", 24, 3418))
    centers.push(new DonationCenter("Auburn Center", 8, 320))
    centers.push(new DonationCenter("Holden Center", 15, 875))
    centers.push(new DonationCenter("Millbury Center", 0, 0))
    centers.push(new DonationCenter("Westborough Center", 32, 2140))

    const [startPage, setStartPage] = useState(0)
    const pageSize = 5
    const visibleCenters = centers.slice(startPage, startPage + pageSize)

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