'use client'

import { useEffect, useState } from 'react'
import { DonationCenter } from '../centers/donationCenter'
import { boxItem, Model } from './boxItem'
import { instance } from './../aws'
import CompleteDonation, { type Receipt } from './complete-donation'

type Item = {
    id: number
    name: string
    lowPrice: number
    highPrice: number
}

export default function BoxPage() {
    const [center, setCenter] = useState<DonationCenter | null>(null)
    const [loaded, setLoaded] = useState(false)

    const [categories, setCategories] = useState<string[]>([])
    const [selectedCategory, setSelectedCategory] = useState('')

    const [items, setItems] = useState<Item[]>([])
    const [selectedItemId, setSelectedItemId] = useState('')
    const [value, setValue] = useState('')

    const [box, setBox] = useState<Model>(() => new Model())
    const [selectedBoxIndex, setSelectedBoxIndex] = useState<number | null>(null)
    const [receipt, setReceipt] = useState<Receipt | null>(null)

    const selectedItem = items.find((item) => String(item.id) === selectedItemId)

    const numericValue = Number(value)
    const canAdd =
        selectedItem !== undefined &&
        value !== '' &&
        Number.isFinite(numericValue) &&
        numericValue >= selectedItem.lowPrice &&
        numericValue <= selectedItem.highPrice

    const boxTotal = box.boxItems.reduce((sum, entry) => sum + entry.price, 0)

    // Get Donation Center
    useEffect(() => {
        const stored = sessionStorage.getItem('selectedCenter')
        if (stored) setCenter(JSON.parse(stored))
        setLoaded(true)
    }, [])

    // Get Categories
    useEffect(() => {
        const controller = new AbortController()

        instance
            .get<{ categories: string[] }>('/listCategories', { signal: controller.signal })
            .then((response) => setCategories(response.data.categories))
            .catch((err) => {
                if (err.name !== 'CanceledError') console.error(err)
            })

        return () => controller.abort()
    }, [])

    // Get Items once Category is selected
    useEffect(() => {
        setSelectedItemId('')
        setValue('')

        if (!selectedCategory) {
            setItems([])
            return
        }

        const controller = new AbortController()

        instance
            .post<{ items: Item[] }>(
                '/listItems',
                { category: selectedCategory },
                { signal: controller.signal }
            )
            .then((response) => setItems(response.data.items))
            .catch((err) => {
                if (err.name !== 'CanceledError') console.error(err)
            })

        return () => controller.abort()
    }, [selectedCategory])

    useEffect(() => {
        setValue('')
    }, [selectedItemId])

    // React only re-renders when state is a NEW object, so each update
    // builds a new Model instead of pushing into the existing one.
    const updateBox = (newBoxItems: boxItem[]) => {
        const next = new Model()
        next.boxItems = newBoxItems
        setBox(next)
    }

    const addToBox = () => {
        if (!selectedItem || !canAdd) return

        updateBox([
            ...box.boxItems,
            new boxItem(selectedCategory, selectedItem.name, numericValue, selectedItem.id),
        ])

        setSelectedItemId('')
        setValue('')
    }

    const removeSelected = () => {
        if (selectedBoxIndex === null) return
        updateBox(box.boxItems.filter((_, i) => i !== selectedBoxIndex))
        setSelectedBoxIndex(null)
    }

    if (!loaded) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">Loading...</section>
                </main>
            </div>
        )
    }

    if (!center) {
        return (
            <div className="page-shell">
                <main className="page-container">
                    <section className="card">No donation center selected.</section>
                </main>
            </div>
        )
    }

    if (receipt) {
        const formattedDate = new Date(receipt.completedOn).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        })

        return (
            <div className="page-shell">
                <main className="page-container">
                    <section id="receipt" className="card">
                        <h1 className="section-title" style={{ marginBottom: '12px' }}>
                            Donazion – Donation Receipt
                        </h1>
                        <p className="card-text" style={{ marginBottom: '4px' }}>Date: {formattedDate}</p>
                        <p className="card-text" style={{ marginBottom: '16px' }}>
                            Donated to: {receipt.name}, {receipt.streetAddress}
                        </p>
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Fair market value</th>
                                </tr>
                            </thead>
                            <tbody>
                                {receipt.items.map((item) => (
                                    <tr key={item.boxItemID}>
                                        <td>{item.name}</td>
                                        <td>${item.value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p style={{ color: 'var(--navy)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '16px' }}>
                            Total: ${receipt.total}
                        </p>
                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button type="button" className="btn-outline" onClick={() => window.print()}>
                                Print receipt
                            </button>
                            <button type="button" className="btn-primary" onClick={() => setReceipt(null)}>
                                Start a new box
                            </button>
                        </div>
                    </section>
                </main>
            </div>
        )
    }

    return (
        <div className="page-shell">
            <main className="page-container">
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px', flexWrap: 'wrap' }}>
                    <h1 className="page-title">Box for: {center.name}</h1>
                    <span style={{ color: 'var(--text-muted)', fontSize: '1.05rem' }}>
                        {center.streetAddress}
                    </span>
                </div>

                <div className="box-layout">
                    <section id="box-items" className="card">
                        <h2 className="card-title" style={{ marginBottom: '14px' }}>Items in the box</h2>
                        {box.boxItems.length === 0 ? (
                            <p className="card-text">No items yet.</p>
                        ) : (
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Category</th>
                                        <th>Value</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {box.boxItems.map((entry, index) => (
                                        <tr
                                            key={index}
                                            className={selectedBoxIndex === index ? 'row-selected' : undefined}
                                            style={{ cursor: 'pointer' }}
                                            onClick={() => setSelectedBoxIndex(selectedBoxIndex === index ? null : index)}
                                        >
                                            <td>{entry.item}</td>
                                            <td>{entry.category}</td>
                                            <td>${entry.price}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        <p style={{ color: 'var(--navy)', fontWeight: 700, fontSize: '1.05rem', marginBottom: '16px' }}>
                            Total: ${boxTotal}
                        </p>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                className="btn-outline"
                                onClick={removeSelected}
                                disabled={selectedBoxIndex === null}
                            >
                                Remove Item
                            </button>
                            <CompleteDonation
                                donationCenterId={center.donationCenterId}
                                boxItems={box.boxItems}
                                onReceipt={setReceipt}
                                onCompleted={() => {
                                    updateBox([])
                                    setSelectedBoxIndex(null)
                                }}
                            />
                        </div>
                    </section>

                    <section id="add-item" className="card" style={{ gap: '14px' }}>
                        <h2 className="card-title" style={{ marginBottom: '0' }}>Add an item</h2>

                        <div className="form-field">
                            <label className="form-label" htmlFor="box-category">Category</label>
                            <select
                                id="box-category"
                                className="form-input"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                            >
                                <option value="">Choose a category</option>
                                {categories.map((name) => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-field">
                            <label className="form-label" htmlFor="box-item">Item</label>
                            <select
                                id="box-item"
                                className="form-input"
                                value={selectedItemId}
                                onChange={(e) => setSelectedItemId(e.target.value)}
                                disabled={!selectedCategory}
                            >
                                <option value="">Choose an item</option>
                                {items.map((item) => (
                                    <option key={item.id} value={item.id}>{item.name}</option>
                                ))}
                            </select>
                        </div>

                        {selectedItem && (
                            <p style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>
                                Price range: ${selectedItem.lowPrice} – ${selectedItem.highPrice}
                            </p>
                        )}

                        <div className="form-field">
                            <label className="form-label" htmlFor="box-value">Value ($)</label>
                            <input
                                id="box-value"
                                className="form-input"
                                style={{ maxWidth: '140px' }}
                                type="number"
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                                min={selectedItem?.lowPrice}
                                max={selectedItem?.highPrice}
                                disabled={!selectedItem}
                            />
                        </div>

                        <div>
                            <button type="button" className="btn-primary" onClick={addToBox} disabled={!canAdd}>
                                Add Item
                            </button>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    )
}
