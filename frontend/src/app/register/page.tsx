// DONATION CENTER REGISTER 
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from "react-oidc-context";
import { signOutRedirect } from '../auth'


export default function RegisterPage() {
    
    const auth = useAuth();

    if (auth.isLoading) {
        return <div>Registration Page Loading - try refreshing...</div>;
    }

    if (auth.error) {
        return <div>Encountering error with Registration page... {auth.error.message}</div>;
    }

    if (auth.isAuthenticated) {
        return (
        <div>
            <h1>Please Complete the Registration Process.</h1>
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
        <h1>Register</h1>
        <div>
          <button onClick={() => auth.signinRedirect()}>Register</button>
        </div>
    </main>
    );

}