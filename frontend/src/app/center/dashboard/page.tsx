// DONATION CENTER DASHBOARD
'use client'

import { useAuth } from "react-oidc-context";
import { signOutRedirect } from '../../auth'

export default function DonationCenterDashboard() {

    const auth = useAuth();

    if (auth.isLoading) {
        return <div>Dashboard Loading - try refreshing...</div>;
    }

    if (auth.error) {
        return <div>Encountering error with Registration page... {auth.error.message}</div>;
    }

    if (auth.isAuthenticated) {
        return (
        <div>
            <p>Registration Complete!</p>
            <pre> Email: {auth.user?.profile.email} </pre>
            <pre> ID Token: {auth.user?.id_token} </pre>
            <pre> Access Token: {auth.user?.access_token} </pre>
            <pre> Refresh Token: {auth.user?.refresh_token} </pre>

            <button onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}>Sign out</button>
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