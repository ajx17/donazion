'use client'

import {useState, useEffect} from 'react'
import DonationCenters from './donation-centers'

type DashboardTotals = {
    donationCenters: number
    categories: number
    categoryItems: number
}

export default function OrganizationDashboardPage() {
    
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [totals, setTotals] = useState<DashboardTotals>({
            donationCenters: 0,
            categories: 0,
            categoryItems: 0
        })


    useEffect(() => {
        const loadDashboard = async () => {
            try {
                
                setLoading(true)
                setError(null)
                
                const response = await fetch(
                    'https://4n4dvnhirb.execute-api.us-east-2.amazonaws.com/Initial/showOrganizationDashboard'
                )

                if (!response.ok) {
                    throw new Error(`Request failed: ${response.status}`)
                }

                const data: DashboardTotals = await response.json()
                setTotals(data)
            } catch (error) {
                console.error('Could not load dashboard:', error)
                setError('Could not load dashboard. Please try refreshing the page.')
            } finally {
                setLoading(false)
            }
        }
            loadDashboard()
        }, [])

    return (
        <main>
            <h1>Organization Dashboard</h1>

            {loading ? (
                <p>Loading dashboard...</p>
            ) : error ? (
                <p role="alert">{error}</p>
            ) : (
                <div>
                    <p>Donation centers: {totals.donationCenters}</p>
                    <p>Categories: {totals.categories}</p>
                    <p>Category items: {totals.categoryItems}</p>
                </div>
            )}

            <DonationCenters />
        </main>
    )
}