'use client'

import axios from 'axios'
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
    const [selectedWishlistId, setSelectedWishlistId] = useState<number | null>(null)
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
            setSelectedWishlistId(null)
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

    if (auth.isLoading) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">Loading...</section>
                </main>
            </div>
        )
    }

    if (!signedIn) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">
                        <h1 className="page-title" style={{ marginBottom: '12px' }}>Wish List</h1>
                        <p className="card-text">Sign in as a donation center to manage your wish list.</p>
                        <div>
                            <button className="btn-primary" type="button" onClick={() => auth.signinRedirect()}>
                                Log In
                            </button>
                        </div>
                    </section>
                </main>
            </div>
        )
    }

    const selectedWishlistItem = wishlist?.find((item) => item.id === selectedWishlistId) ?? null

    return (
        <div className="page-shell">
            <main className="page-container">
                <h1 className="page-title">Wish List</h1>

                <div className="box-layout">
                    <section className="card">
                        <h2 className="card-title" style={{ marginBottom: '14px' }}>Items this center wants</h2>

                        {wishlistError && <p className="alert-error" role="alert">{wishlistError}</p>}
                        {wishlist === null && !wishlistError && <p className="card-text">Loading saved items...</p>}
                        {wishlist?.length === 0 && <p className="card-text">Your wish list is empty.</p>}

                        {wishlist && wishlist.length > 0 && (
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Category</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {wishlist.map((item) => (
                                        <tr
                                            key={item.id}
                                            className={selectedWishlistId === item.id ? 'row-selected' : undefined}
                                            style={{ cursor: 'pointer' }}
                                            onClick={() => setSelectedWishlistId(selectedWishlistId === item.id ? null : item.id)}
                                        >
                                            <td>{item.name}</td>
                                            <td>{item.category}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        <div>
                            <button
                                type="button"
                                className="btn-outline"
                                disabled={saving || !selectedWishlistItem}
                                onClick={() => selectedWishlistItem && void removeItem(selectedWishlistItem)}
                            >
                                Remove Item
                            </button>
                        </div>
                    </section>

                    <section className="card" style={{ gap: '14px' }}>
                        <h2 className="card-title" style={{ marginBottom: '0' }}>Add an item</h2>

                        <form
                            onSubmit={(event) => { event.preventDefault(); void addItem() }}
                            style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
                        >
                            <div className="form-field">
                                <label className="form-label" htmlFor="wishlist-category">Category</label>
                                <select
                                    id="wishlist-category"
                                    className="form-input"
                                    value={category}
                                    disabled={saving}
                                    onChange={(event) => {
                                        setCategory(event.target.value)
                                        setItems([])
                                        setItemId('')
                                        setCatalogError('')
                                    }}
                                >
                                    <option value="">Select a category</option>
                                    {categories.map((name) => <option key={name}>{name}</option>)}
                                </select>
                            </div>

                            <div className="form-field">
                                <label className="form-label" htmlFor="wishlist-item">Item</label>
                                <select
                                    id="wishlist-item"
                                    className="form-input"
                                    value={itemId}
                                    disabled={saving || items.length === 0}
                                    onChange={(event) => setItemId(event.target.value)}
                                >
                                    <option value="">Select an item</option>
                                    {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                                </select>
                            </div>

                            <div>
                                <button type="submit" className="btn-primary" disabled={!itemId || saving}>
                                    {saving ? 'Adding...' : 'Add to Wish List'}
                                </button>
                            </div>
                        </form>

                        {catalogError && <p className="alert-error" role="alert">{catalogError}</p>}
                        {error && <p className="alert-error" role="alert">{error}</p>}
                        {message && <p className="alert-success" role="status">{message}</p>}
                    </section>
                </div>
            </main>
        </div>
    )
}
