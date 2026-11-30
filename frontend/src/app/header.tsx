import Link from 'next/link'

export default function Header() {
  return (
    <header className="header">
      <Link className="brand" href="/" >Donazion</Link>
      <Link href="/org/dashboard">Organization Dashboard</Link>
      <Link href="/centers">Find Donation Centers</Link>
      <Link href="/org/categories">Categories</Link>
      <Link href="/register">Register Donation Center</Link>
      {/* <Link href="/login">Log in</Link> */}
      <Link href="/center/dashboard">Donation Center Dashboard</Link>
    </header>
  )
}