// CHANGE PASSWORD
'use client'

import { useState } from 'react'
import { useAuth } from 'react-oidc-context'

export default function ChangePasswordPage() {
  const auth = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  if (auth.isLoading) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">Loading - try refreshing...</section>
        </main>
      </div>
    )
  }

  if (auth.error) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <p className="alert-error">Encountering error... {auth.error.message}</p>
          </section>
        </main>
      </div>
    )
  }

  if (!auth.isAuthenticated || !auth.user?.access_token) {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <h1 className="card-title" style={{ fontSize: '1.35rem' }}>
              Change Organization Password
            </h1>
            <p className="card-text">You must be logged in to change your password.</p>
            <div>
              <button className="btn-primary" onClick={() => auth.signinRedirect()}>
                Log In
              </button>
            </div>
          </section>
        </main>
      </div>
    )
  }

  if ((auth.user.profile['cognito:username'] as string) !== 'donazion') {
    return (
      <div className="page-shell">
        <main className="page-container">
          <section className="card">
            <h1 className="card-title" style={{ fontSize: '1.35rem', marginBottom: '16px' }}>
              Change Organization Password
            </h1>
            <p className="alert-error" role="alert">
              Unauthorized: only the organization account can change password.
            </p>
          </section>
        </main>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('https://cognito-idp.us-east-2.amazonaws.com/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-amz-json-1.1',
          'X-Amz-Target': 'AWSCognitoIdentityProviderService.ChangePassword',
        },
        body: JSON.stringify({
          AccessToken: auth.user?.access_token,
          PreviousPassword: currentPassword,
          ProposedPassword: newPassword,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || 'Failed to change password.')
      }

      setSuccess('Password changed successfully.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell">
      <main className="page-container" style={{ maxWidth: '520px' }}>
        <section className="card">
          <h1 className="card-title" style={{ fontSize: '1.35rem', marginBottom: '16px' }}>
            Change Organization Password
          </h1>

          {error && <div className="alert-error" role="alert">{error}</div>}
          {success && <div className="alert-success">✓ {success}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-field">
              <label className="form-label" htmlFor="current-password">Current Password</label>
              <input
                className="form-input"
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="new-password">New Password</label>
              <input
                className="form-input"
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="confirm-password">Confirm New Password</label>
              <input
                className="form-input"
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? 'Changing...' : 'Change Password'}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  )
}
