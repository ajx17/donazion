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
      window.location.href = "/dashboard";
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
          <button onClick={() => auth.signinRedirect()}>Sign in or Sign up</button>
        </div>
        <Image
          className={styles.logo}
          src="/next.svg"
          alt="Next.js logo"
          width={100}
          height={20}
          priority
        />
        <div className={styles.intro}>
          <h1>
            To get started, edit the{" "}
            <code className={styles.code}>page.tsx</code> file.
          </h1>
          <p>
            Looking for a starting point or more instructions? Head over to{" "}
            <a
              href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
              target="_blank"
              rel="noopener noreferrer"
            >
              Templates
            </a>{" "}
            or the{" "}
            <a
              href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
              target="_blank"
              rel="noopener noreferrer"
            >
              Learning
            </a>{" "}
            center.
          </p>
        </div>
        <div className={styles.ctas}>
          <a
            className={styles.primary}
            href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image
              className={styles.logo}
              src="/vercel.svg"
              alt="Vercel logomark"
              width={16}
              height={14}
            />
            Deploy Now
          </a>
          <a
            className={styles.secondary}
            href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template&utm_campaign=create-next-app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Documentation
          </a>
        </div>
      </main>
    </div>
  );
}
