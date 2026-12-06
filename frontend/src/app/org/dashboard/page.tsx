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
        <div className="page-shell">
            <main className="page-container">
                <h1 className="page-title">Dashboard</h1>

                {loading ? (
                    <section className="card">Loading dashboard...</section>
                ) : error ? (
                    <section className="card">
                        <p className="alert-error" role="alert">{error}</p>
                    </section>
                ) : (
                    <section className="card-grid">
                        <div className="card">
                            <p className="stat-value">{totals.donationCenters}</p>
                            <p className="stat-label">Donation centers</p>
                        </div>
                        <div className="card">
                            <p className="stat-value">{totals.categories}</p>
                            <p className="stat-label">Categories</p>
                        </div>
                        <div className="card">
                            <p className="stat-value">{totals.categoryItems}</p>
                            <p className="stat-label">Category items</p>
                        </div>
                    </section>
                )}

                <DonationCenters />
            </main>
        </div>
    )
}