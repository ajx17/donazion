'use client';
import { useEffect } from "react";
import { signOutRedirect } from './auth'
import { instance } from './aws'

import { useAuth } from "react-oidc-context";

export default function Home() {

  const auth = useAuth(); // login state
  const username = auth.user?.profile["cognito:username"] as string | undefined;
  const token = auth.user?.id_token;

  useEffect(() => {
    if (!auth.isAuthenticated) return;

    if (username === "donazion") {
      window.location.href = "/org/dashboard";
      return;
    }

    if (!token) return;

    instance
      .post('/showDonationCenterDashboard', {}, {
        headers: { Authorization: token },
      })
      .then(() => {
        window.location.href = "/center/dashboard";
      })
      .catch((err) => {
        if (err?.response?.status === 400) {
          window.location.href = "/register";
        } else {
          window.location.href = "/center/dashboard";
        }
      });
  }, [auth.isAuthenticated, username, token]);

  if (auth.isLoading) {
    return <div>Loading - try refreshing page...</div>;
  }

  if (auth.error) {
    return <div>Encountering error... {auth.error.message}</div>;
  }

  if (auth.isAuthenticated) {
    return (
      <div>
        <p>Authentication Success... Redirecting</p>
        <pre> Username: {username}</pre>
        <pre> Email: {auth.user?.profile.email} </pre>

        <button onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}>Sign out</button>
      </div>
    );
  }


  return (
    <div className="page-shell">
      <main className="page-container">
        <section className="hero-card">
          <h1 className="hero-title">
            Optimizing donations of goods and equipment, one box at a time.
          </h1>
          <p className="hero-subtitle">
            Find a donation center, pack a box, and get a receipt for your donated items.
          </p>
        </section>

        <section className="card-grid">
          <div className="card">
            <div>
              <h2 className="card-title">I want to donate</h2>
              <p className="card-text">No account is needed.</p>
            </div>
            <div>
              <button
                className="btn-primary"
                onClick={() => window.location.href = "/centers"}
              >
                Find Donation Centers
              </button>
            </div>
          </div>

          <div className="card">
            <div>
              <h2 className="card-title">I have an account</h2>
              <p className="card-text">Organization or Donation Center staff.</p>
            </div>
            <div>
              <button
                className="btn-primary"
                onClick={() => auth.signinRedirect()}
              >
                Log in
              </button>
            </div>
          </div>

          <div className="card">
            <div>
              <h2 className="card-title">My center is not listed</h2>
              <p className="card-text">Register a new donation center.</p>
            </div>
            <div>
              <button
                className="btn-outline"
                onClick={() => window.location.href = "/register"}
              >
                Register Donation Center
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
