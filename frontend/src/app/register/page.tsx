// DONATION CENTER REGISTER 
'use client'

import { useAuth } from "react-oidc-context";
import { signOutRedirect } from '../auth'                              // directive to clarify client-side. Place at top of ALL .tsx files
import React from 'react'
import { instance } from './../aws'          // centralize access to instance




export default function RegisterPage() {

    const [centerName, setCenterName] = React.useState("")
    
    const auth = useAuth();

    if (auth.isLoading) {
        return <div>Registration Page Loading - try refreshing...</div>;
    }

    if (auth.error) {
        return <div>Encountering error with Registration page... {auth.error.message}</div>;
    }

    if (auth.isAuthenticated) {

        interface registerDonationCenter {
            centerName: string
            streetAddress: string
            gpsLongitude: number
            gpsLatitude: number
            username: string
        }
        
        const registerDonationCenter = () => {
            const centerNameInput = document.getElementById("center-name") as HTMLInputElement
            const streetAddressInput = document.getElementById("street-address") as HTMLInputElement
            const gpsLongitudeInput = document.getElementById("gps-longitude") as HTMLInputElement
            const gpsLatitudeInput = document.getElementById("gps-latitude") as HTMLInputElement

            const msg:registerDonationCenter = {
                centerName: centerNameInput.value,
                streetAddress: streetAddressInput.value,
                gpsLongitude: Number(gpsLongitudeInput.value),
                gpsLatitude: Number(gpsLatitudeInput.value),
                username: auth.user?.profile["cognito:username"] as string
            }
            // centerNameInput.value = ""
            // streetAddressInput.value = ""
            // GpsLongitudeInput.value = ""      // uncomment when testing is done
            // GpsLatitudeInput.value = ""

            
            instance.post('/registerDonationCenter', msg).then((response) => {

                setCenterName(response.data.centerName)
                window.location.href = "/center/dashboard";

            })
        }


        return (
        <div>
            <h1>Please Complete the Registration Process.</h1>
            <pre> Email: {auth.user?.profile.email} </pre>
            <pre> Username: {auth.user?.profile["cognito:username"] as string}</pre>

            {/* testing */}
            {/* <pre> ID Token: {auth.user?.id_token} </pre>
            <pre> Access Token: {auth.user?.access_token} </pre>
            <pre> Refresh Token: {auth.user?.refresh_token} </pre> */}

            <b>Center Name: </b><b>{centerName}</b><input className="custom-input" id="center-name"></input><br></br>
            <b>Street Address: </b><input className="custom-input" id="street-address"></input><br></br>
            <b>GPS Longitude: </b><input className="custom-input" id="gps-longitude"></input><br></br>
            <b>GPS Latitude: </b><input className="custom-input" id="gps-latitude"></input><br></br>
            <button className="button" onClick={() => registerDonationCenter()}>Complete Registration</button>
            <br></br>
            <button onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}>Sign out</button>
        </div>
        );
    }

    return (
    <main>
        <h1>Please "Create an Account" to Register</h1>
        <div>
          <button onClick={() => auth.signinRedirect()}>Create an Account</button>
        </div>
    </main>
    );

}