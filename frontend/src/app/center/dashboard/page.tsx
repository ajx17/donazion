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
    const username = auth.user?.profile["cognito:username"] as string | undefined;

    useEffect(() => {
        if (!auth.isAuthenticated) return;

        if (username === 'donazion') {
            window.location.href = '/org/dashboard';
            return;
        }

        if (!token) return;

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
    }, [auth.isAuthenticated, username, token]);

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

    const removeDonationCenter = async () => {
        const username = auth.user?.profile["cognito:username"] as string
        if (username === 'donazion') {
            setDashboardError('The donazion organization account cannot be deleted.')
            return
        }

        const msg:removeDonationCenter = {
            username
        }

        try {
            await instance.post('/removeDonationCenter', msg, {
                headers: token ? { Authorization: token } : undefined,
            })

            if (auth.user?.access_token) {
                const response = await fetch('https://cognito-idp.us-east-2.amazonaws.com/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-amz-json-1.1',
                        'X-Amz-Target': 'AWSCognitoIdentityProviderService.DeleteUser',
                    },
                    body: JSON.stringify({
                        AccessToken: auth.user.access_token,
                    }),
                })

                if (!response.ok) {
                    const data = await response.json().catch(() => ({}))
                    throw new Error(data.message || 'Failed to delete Cognito account.')
                }
            }

            await auth.removeUser()
            signOutRedirect()
        } catch (err) {
            setDashboardError(err instanceof Error ? err.message : 'Could not remove donation center.')
        }
    }

    if (auth.isAuthenticated && username === 'donazion') {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">Redirecting to Organization Dashboard...</section>
                </main>
            </div>
        );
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

                    {(auth.user?.profile["cognito:username"] as string) !== 'donazion' && (
                        <section className="card" style={{ maxWidth: '500px' }}>
                            <h2 className="card-title">Leave Donazion</h2>
                            <p className="card-text">Removing this center also logs you out.</p>
                            <div>
                                <button className="btn-danger-outline" onClick={() => { removeDonationCenter() }}>
                                    Remove Donation Center
                                </button>
                            </div>
                        </section>
                    )}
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
