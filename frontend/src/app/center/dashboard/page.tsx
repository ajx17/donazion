// DONATION CENTER DASHBOARD
'use client'

import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import Link from 'next/link'
import { signOutRedirect } from '../../auth'
import { instance } from './../../aws'
import Inventory from './inventory'

interface DashboardData {
    donationCenterId: string
    name: string
    totalItemCount: number
    totalInventoryValue: number
}

export default function DonationCenterDashboard() {

    const auth = useAuth();

    const [dashboard, setDashboard] = useState<DashboardData | null>(null);
    const [dashboardError, setDashboardError] = useState<string | null>(null);
    const [dashboardLoading, setDashboardLoading] = useState(false);

    const token = auth.user?.id_token;

    useEffect(() => {
        if (!auth.isAuthenticated || !token) return;

        let cancelled = false;
        setDashboardLoading(true);
        setDashboardError(null);

        instance.post('/showDonationCenterDashboard', {}, {
            headers: { Authorization: token }
        })
            .then((response) => {
                if (!cancelled) setDashboard(response.data as DashboardData);
            })
            .catch((err) => {
                if (cancelled) return;
                setDashboardError(err?.response?.data?.error ?? 'Could not load the dashboard.');
            })
            .finally(() => {
                if (!cancelled) setDashboardLoading(false);
            });

        return () => { cancelled = true; };
    }, [auth.isAuthenticated, token]);

    if (auth.isLoading) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">Dashboard Loading - try refreshing...</section>
                </main>
            </div>
        );
    }

    if (auth.error) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">
                        <p className="alert-error">Encountering error with Dashboard... {auth.error.message}</p>
                    </section>
                </main>
            </div>
        );
    }


    interface removeDonationCenter {
        username: string
    }

    const removeDonationCenter = () => {
        const msg:removeDonationCenter = {
            username: auth.user?.profile["cognito:username"] as string
        }

        instance.post('/removeDonationCenter', msg).then((response) => {
            auth.removeUser()
            signOutRedirect()
        })
    }

    if (auth.isAuthenticated) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <h1 className="page-title">
                        Dashboard{dashboard ? `: ${dashboard.name}` : ''}
                    </h1>

                    {dashboardLoading && (
                        <section className="card">Loading dashboard...</section>
                    )}
                    {dashboardError && (
                        <section className="card">
                            <p className="alert-error" role="alert">{dashboardError}</p>
                        </section>
                    )}

                    {dashboard && (
                        <>
                            <section className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 320px))' }}>
                                <div className="card">
                                    <p className="stat-value">{dashboard.totalItemCount}</p>
                                    <p className="stat-label">Total items in inventory</p>
                                </div>
                                <div className="card">
                                    <p className="stat-value">${dashboard.totalInventoryValue.toLocaleString()}</p>
                                    <p className="stat-label">Total inventory value</p>
                                </div>
                            </section>

                            <Inventory donationCenterId={dashboard.donationCenterId} />
                        </>
                    )}

                    <section className="card" style={{ maxWidth: '500px' }}>
                        <h2 className="card-title">Leave Donazion</h2>
                        <p className="card-text">Removing this center also logs you out.</p>
                        <div>
                            <button className="btn-danger-outline" onClick={() => { removeDonationCenter() }}>
                                Remove Donation Center
                            </button>
                        </div>
                    </section>
                </main>
            </div>
        );
    }

    return (
        <div className="page-shell">
            <main className="page-container">
                <section className="card">
                    <h1 className="card-title" style={{ fontSize: '1.35rem' }}>
                        You are currently not registered!
                    </h1>
                    <p className="card-text">Please register your donation center to access the dashboard.</p>
                    <div>
                        <a className="btn-primary" href="/register">Click to Register</a>
                    </div>
                </section>
            </main>
        </div>
    )
}
