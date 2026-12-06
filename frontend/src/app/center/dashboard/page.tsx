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
        return <div>Dashboard Loading - try refreshing...</div>;
    }

    if (auth.error) {
        return <div>Encountering error with Registration page... {auth.error.message}</div>;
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
        <div>
            <h2>Donation Center Dashboard</h2>
            <Link href="/center/wishlist">Wish List</Link>
            {dashboard && <h3>{dashboard.name}</h3>}
            <pre> Username: {auth.user?.profile["cognito:username"] as string}</pre>
            <pre> Email: {auth.user?.profile.email} </pre>

            {dashboardLoading && <p>Loading inventory...</p>}
            {dashboardError && <p style={{ color: 'red' }}>{dashboardError}</p>}

            {dashboard && (
                <>
                    <p>Total Items in Inventory: {dashboard.totalItemCount}</p>
                    <p>Total Inventory Value: ${dashboard.totalInventoryValue.toFixed(2)}</p>
                    <Inventory donationCenterId={dashboard.donationCenterId} />
                </>
            )}

            {/* testing */}
            {/* <pre> ID Token: {auth.user?.id_token} </pre>
            <pre> Access Token: {auth.user?.access_token} </pre> 
            <pre> Refresh Token: {auth.user?.refresh_token} </pre> */}
            

            <button onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}>Sign out</button><br></br>
            <p>Leave Donazion</p>
            <p>Removing this center also logs you out</p>
            <button onClick={() => { removeDonationCenter() }}>Remove Donation Center</button>
        </div>
        );
    }

 

    return (
    <main>
        <h1>You are currently not registered!</h1>
        <div>
          <a href="/register">Click to Register</a>
        </div>
    </main>
    )
}
