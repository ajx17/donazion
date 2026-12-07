'use client'

import {useState, useEffect} from 'react'
import { useAuth } from 'react-oidc-context'
import DonationCenters from './donation-centers'

type DashboardTotals = {
    donationCenters: number
    categories: number
    categoryItems: number
}

export default function OrganizationDashboardPage() {
    const auth = useAuth()
    const token = auth.user?.id_token
    const username = auth.user?.profile['cognito:username'] as string | undefined

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [totals, setTotals] = useState<DashboardTotals>({
            donationCenters: 0,
            categories: 0,
            categoryItems: 0
        })


    useEffect(() => {
        if (!auth.isAuthenticated || !token || username !== 'donazion') return

        const loadDashboard = async () => {
            try {
                
                setLoading(true)
                setError(null)
                
                const response = await fetch(
                    'https://4n4dvnhirb.execute-api.us-east-2.amazonaws.com/Initial/showOrganizationDashboard',
                    {
                        headers: { Authorization: token },
                    }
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
        }, [auth.isAuthenticated, token, username])

    if (auth.isLoading) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">Loading...</section>
                </main>
            </div>
        )
    }

    if (!auth.isAuthenticated) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">
                        <h1 className="page-title" style={{ marginBottom: '12px' }}>Dashboard</h1>
                        <p className="card-text">You must be logged in as donazion to view the organization dashboard.</p>
                        <div>
                            <button className="btn-primary" onClick={() => auth.signinRedirect()}>Log In</button>
                        </div>
                    </section>
                </main>
            </div>
        )
    }

    if (username !== 'donazion') {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">
                        <h1 className="page-title" style={{ marginBottom: '12px' }}>Dashboard</h1>
                        <p className="alert-error" role="alert">Unauthorized: only the donazion account can view this page.</p>
                    </section>
                </main>
            </div>
        )
    }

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