// DONATION CENTER REGISTER
'use client'

import { useAuth } from "react-oidc-context";
import { signOutRedirect } from '../auth'
import React from 'react'
import { instance } from './../aws'

export default function RegisterPage() {
  const [centerName, setCenterName] = React.useState("")
  const [streetAddress, setStreetAddress] = React.useState("")
  const [gpsLongitude, setGpsLongitude] = React.useState("")
  const [gpsLatitude, setGpsLatitude] = React.useState("")
  const [registeredName, setRegisteredName] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">Registration Page Loading - try refreshing...</section>
        </main>
      </div>
    );
  }

  if (auth.error) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <p className="alert-error">Encountering error with Registration page... {auth.error.message}</p>
          </section>
        </main>
      </div>
    );
  }

  if (auth.isAuthenticated) {
    const username = auth.user?.profile["cognito:username"] as string;

    if (username === "donazion") {
      return (
        <div className="page-shell">
          <main className="page-container">
            <section className="card">
              <h1 className="card-title" style={{ fontSize: '1.35rem', marginBottom: '16px' }}>
                Register Donation Center
              </h1>
              <p className="alert-error" role="alert">
                The organization account cannot register a donation center.
              </p>
            </section>
          </main>
        </div>
      );
    }

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (username === "donazion") return;
      setError(null);
      setLoading(true);

      instance
        .post('/registerDonationCenter', {
          centerName,
          streetAddress,
          gpsLongitude: Number(gpsLongitude),
          gpsLatitude: Number(gpsLatitude),
          username,
        })
        .then((response) => {
          const name = response.data?.centerName || centerName;
          setRegisteredName(name);
          window.location.href = "/center/dashboard";
        })
        .catch((err) => {
          setError(err?.response?.data?.error ?? "Could not complete registration.");
        })
        .finally(() => {
          setLoading(false);
        });
    };

    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <h1 className="card-title" style={{ fontSize: '1.35rem', marginBottom: '16px' }}>
              Register Donation Center
            </h1>

            {registeredName && (
              <div className="alert-success">
                ✓ Registration complete. {registeredName} is now registered with Donazion.
              </div>
            )}

            {error && <div className="alert-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label" htmlFor="center-name">Center name</label>
                  <input
                    className="form-input"
                    id="center-name"
                    value={centerName}
                    onChange={(e) => setCenterName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="street-address">Street address</label>
                  <input
                    className="form-input"
                    id="street-address"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="gps-longitude">GPS longitude</label>
                  <input
                    className="form-input"
                    id="gps-longitude"
                    type="number"
                    step="any"
                    value={gpsLongitude}
                    onChange={(e) => setGpsLongitude(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="gps-latitude">GPS latitude</label>
                  <input
                    className="form-input"
                    id="gps-latitude"
                    type="number"
                    step="any"
                    value={gpsLatitude}
                    onChange={(e) => setGpsLatitude(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="username">Username</label>
                  <input
                    className="form-input"
                    id="username"
                    value={username ?? ""}
                    readOnly
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="email">Email</label>
                  <input
                    className="form-input"
                    id="email"
                    value={(auth.user?.profile.email as string) ?? ""}
                    readOnly
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Registering..." : "Register"}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}
                >
                  Sign out
                </button>
              </div>
            </form>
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
            Register Donation Center
          </h1>
          <p className="card-text">
            Please create an account or log in to register a new donation center.
          </p>
          <div>
            <button className="btn-primary" onClick={() => auth.signinRedirect()}>
              Create an Account
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
