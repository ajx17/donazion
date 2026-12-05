'use client';

import Link from 'next/link'
import { useAuth } from 'react-oidc-context'
import { signOutRedirect } from './auth'

export default function Header() {
  const auth = useAuth();

  if (auth.isLoading) {
    return <div>Loading - try refreshing page...</div>;
  }

  if (auth.error) {
    return <div>Encountering error... {auth.error.message}</div>;
  }

  if (auth.isAuthenticated) {
    if ((auth.user?.profile["cognito:username"] as string) === "donazion") {
      return (
        <header className="header">
          <Link className="brand" href="/" >Donazion</Link>
          <p style={{ color: 'white', backgroundColor: 'rgba(128, 128, 128, 0.35)', borderRadius: '9999px', padding: '4px 12px' }}>Organization</p>
          <Link href="/org/dashboard">Dashboard</Link>      
          <Link href="/org/categories">Categories</Link>  
          <Link href="/org/centers">Donation Centers</Link>
          <Link href="/org/password">Change Password</Link>
          <button
            onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}
            style={{ border: '1px solid #60a5fa', borderRadius: '8px', padding: '6px 12px', backgroundColor: 'transparent', color: 'white', cursor: 'pointer', marginLeft: 'auto' }}
          >
            Log out
          </button>
        </header>
      )

    } else {
      return (
        <header className="header">
          <Link className="brand" href="/" >Donazion</Link>
          <p style={{ color: 'white', backgroundColor: 'rgba(128, 128, 128, 0.35)', borderRadius: '9999px', padding: '4px 12px' }}>Donation Center</p>
          <Link href="/center/dashboard">Dashboard</Link> 
          <Link href="/wishlist">Wish List</Link>     
          <Link href="/register">Register Donation Center</Link>
          <button
            onClick={() => { auth.removeUser().then(() => signOutRedirect()) }}
            style={{ border: '1px solid #60a5fa', borderRadius: '8px', padding: '6px 12px', backgroundColor: 'transparent', color: 'white', cursor: 'pointer', marginLeft: 'auto' }}
          >
            Log out
          </button>
        </header>
      )
    }
    
  }

  return (
    <header className="header">
      <Link className="brand" href="/" >Donazion</Link>
      <Link href="/">Home</Link>
      <Link href="/centers">Find Donation Centers</Link>
      <a href="#" onClick={(e) => { e.preventDefault(); auth.signinRedirect(); }}>Log in</a>
      <Link href="/register">Register Donation Center</Link>
    </header>
  )
}