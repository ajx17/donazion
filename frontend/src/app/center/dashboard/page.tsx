// DONATION CENTER DASHBOARD
'use client'

import { useAuth } from "react-oidc-context";
import { signOutRedirect } from '../../auth'
import { instance } from './../../aws'

export default function DonationCenterDashboard() {

    const auth = useAuth();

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
            <p>Donation Center Dashboard</p>
            <pre> Username: {auth.user?.profile["cognito:username"] as string}</pre>
            <pre> Email: {auth.user?.profile.email} </pre>

            {/* testing */}
            {/* <pre> ID Token: {auth.user?.id_token} </pre>
            <pre> Access Token: {auth.user?.access_token} </pre> 
            <pre> Refresh Token: {auth.user?.refresh_token} </pre> */}
            

            <button onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}>Sign out</button><br></br>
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