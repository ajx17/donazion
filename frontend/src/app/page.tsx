'use client';
import Image from "next/image";
import styles from "./page.module.css";
import { signOutRedirect } from './auth'

import { useAuth } from "react-oidc-context";

export default function Home() {

  const auth = useAuth(); // login state

  if (auth.isLoading) {
    return <div>Loading - try refreshing page...</div>;
  }

  if (auth.error) {
    return <div>Encountering error... {auth.error.message}</div>;
  }

  if (auth.isAuthenticated) {
    if ((auth.user?.profile["cognito:username"] as string) === "donazion") {
      window.location.href = "/org/dashboard";
    } else {
      window.location.href = "/center/dashboard";
    }

    return (
      <div>
        <p>Authentication Success... Redirecting</p>
        <pre> Username: {auth.user?.profile["cognito:username"] as string}</pre>
        <pre> Email: {auth.user?.profile.email} </pre>

        {/* testing */}
        {/* <pre> ID Token: {auth.user?.id_token} </pre>
        <pre> Access Token: {auth.user?.access_token} </pre>
        <pre> Refresh Token: {auth.user?.refresh_token} </pre> */}

        <button onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}>Sign out</button>
      </div>
    );
  }


  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div>
          <p>I want to donate</p>
          <button onClick={() => window.location.href = "/centers"}>Find Donation Centers</button><br></br>
          <p>_______________________</p>
          <p>I have an account</p>
          <button onClick={() => auth.signinRedirect()}>Log In</button>
          <p>_______________________</p>
          <p>My center is not listed</p>
          <button onClick={() => window.location.href = "/register"}>Register Donation Center</button><br></br>
        </div>
      </main>
    </div>
  );
}
