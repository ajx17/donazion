'use client';

import Link from 'next/link'
import { useAuth } from 'react-oidc-context'

export default function Header() {
  const auth = useAuth();

  return (
    <header className="header">
      <Link className="brand" href="/" >Donazion</Link>
      <Link href="/">Home</Link>
      <Link href="/centers">Find Donation Centers</Link>
      <a href="#" onClick={(e) => { e.preventDefault(); auth.signinRedirect(); }}>Log in</a>
      <Link href="/register">Register Donation Center</Link>
      <Link href="/org/dashboard">Organization Dashboard</Link>      
      <Link href="/org/categories">Categories</Link>      
      
      <Link href="/center/dashboard">Donation Center Dashboard</Link>
    </header>
  )
}