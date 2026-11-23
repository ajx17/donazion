import Link from 'next/link'

export default function Header() {
  return (
    <header className="header">
      <span className="brand">Donazion</span>
      <Link href="/dashboard">Home</Link>
      <Link href="/centers">Find Donation Centers</Link>
      <Link href="/categories">Categories</Link>
      <Link href="/register">Register DonationCenter</Link>
      <Link href="/login">Log in</Link>
    </header>
  )
}