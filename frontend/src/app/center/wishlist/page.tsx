'use client'

import axios from 'axios'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { instance } from '../../aws'

type Item = { id: number; name: string }
type WishlistItem = Item & { category: string }

export default function WishlistPage() {
    const auth = useAuth()
    const token = auth.user?.id_token
    const signedIn = auth.isAuthenticated && Boolean(token)
    const [categories, setCategories] = useState<string[]>([])
    const [category, setCategory] = useState('')
    const [items, setItems] = useState<Item[]>([])
    const [itemId, setItemId] = useState('')
    const [catalogError, setCatalogError] = useState('')
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [saving, setSaving] = useState(false)
    const [wishlist, setWishlist] = useState<WishlistItem[] | null>(null)
    const [wishlistError, setWishlistError] = useState('')
    const [wishlistVersion, setWishlistVersion] = useState(0)

    useEffect(() => {
        if (!signedIn || !token) return
        const controller = new AbortController()
        instance.get<{ items: WishlistItem[] }>('/listWishlistItems', {
            headers: { Authorization: token },
            signal: controller.signal
        }).then(({ data }) => {
            setWishlist(data.items)
            setWishlistError('')
        }).catch((error) => {
            if (!axios.isCancel(error)) setWishlistError('Could not load your wish list.')
        })
        return () => controller.abort()
    }, [signedIn, token, wishlistVersion])

    useEffect(() => {
        if (!signedIn) return
        const controller = new AbortController()
        instance.get<{ categories: string[] }>('/listCategories', { signal: controller.signal })
            .then(({ data }) => setCategories(data.categories))
            .catch((error) => {
                if (!axios.isCancel(error)) setCatalogError('Could not load categories.')
            })
        return () => controller.abort()
    }, [signedIn])

    useEffect(() => {
        if (!signedIn || !category) return
        const controller = new AbortController()
        instance.post<{ items: Item[] }>('/listItems', { category }, { signal: controller.signal })
            .then(({ data }) => setItems(data.items))
            .catch((error) => {
                if (!axios.isCancel(error)) setCatalogError('Could not load items.')
            })
        return () => controller.abort()
    }, [category, signedIn])

    async function addItem() {
        const selectedItem = items.find((item) => String(item.id) === itemId)
        if (!selectedItem || !token || saving) return

        setSaving(true)
        setError('')
        setMessage('')
        try {
            await instance.post('/addWishlistItem', { itemId: selectedItem.id }, {
                headers: { Authorization: token }
            })
            setMessage(selectedItem.name + ' was added to your wish list.')
            setItemId('')
            setWishlistVersion((version) => version + 1)
        } catch (error) {
            const apiMessage = axios.isAxiosError<{ error?: string }>(error)
                ? error.response?.data?.error
                : undefined
            setError(apiMessage ?? 'Could not add the wishlist item.')
        } finally {
            setSaving(false)
        }
    }

    async function removeItem(item: WishlistItem) {
        if (!token || saving) return

        setSaving(true)
        setError('')
        setMessage('')
        try {
            await instance.post('/removeWishlistItem', { itemId: item.id }, {
                headers: { Authorization: token }
            })
            setMessage(item.name + ' was removed from your wish list.')
            setWishlistVersion((version) => version + 1)
        } catch (error) {
            const apiMessage = axios.isAxiosError<{ error?: string }>(error)
                ? error.response?.data?.error
                : undefined
            setError(apiMessage ?? 'Could not remove the wishlist item.')
        } finally {
            setSaving(false)
        }
    }

    if (auth.isLoading) return <p>Loading...</p>
    if (!signedIn) return <p>Sign in as a donation center to manage your wish list.</p>

    return (
        <main>
            <Link href="/center/dashboard">Donation Center Dashboard</Link>
            <h1>Wish List</h1>
            <h2>Saved items</h2>
            {wishlistError && <p role="alert">{wishlistError}</p>}
            {wishlist === null && !wishlistError && <p>Loading saved items...</p>}
            {wishlist?.length === 0 && <p>Your wish list is empty.</p>}
            {wishlist && wishlist.length > 0 && (
                <ul>
                    {wishlist.map((item) => (
                        <li key={item.id}>
                            {item.name} ({item.category}){' '}
                            <button type="button" disabled={saving} onClick={() => void removeItem(item)}>
                                Remove {item.name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <form onSubmit={(event) => { event.preventDefault(); void addItem() }}>
                <label htmlFor="wishlist-category">Category</label>
                <select id="wishlist-category" value={category} disabled={saving} onChange={(event) => {
                    setCategory(event.target.value)
                    setItems([])
                    setItemId('')
                    setCatalogError('')
                }}>
                    <option value="">Select a category</option>
                    {categories.map((name) => <option key={name}>{name}</option>)}
                </select>

                <label htmlFor="wishlist-item">Item</label>
                <select id="wishlist-item" value={itemId} disabled={saving || items.length === 0}
                    onChange={(event) => setItemId(event.target.value)}>
                    <option value="">Select an item</option>
                    {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>

                <button type="submit" disabled={!itemId || saving}>
                    {saving ? 'Adding...' : 'Add to Wish List'}
                </button>
            </form>
            {catalogError && <p role="alert">{catalogError}</p>}
            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
        </main>
    )
}
