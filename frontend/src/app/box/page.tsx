'use client'

import { useEffect, useState } from 'react'
import { DonationCenter } from '../centers/donationCenter'
import { instance } from './../aws'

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

    // Derived from state, so it can never get out of sync with the list
    const selectedItem = items.find((item) => String(item.id) === selectedItemId)

    // Load the selected center once on mount
    useEffect(() => {
        const stored = sessionStorage.getItem('selectedCenter')
        if (stored) setCenter(JSON.parse(stored))
        setLoaded(true)
    }, [])

    // Load categories once on mount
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

    // Load items whenever the selected category changes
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

    // Clear the value when a different item is picked
    useEffect(() => {
        setValue('')
    }, [selectedItemId])

    if (!loaded) return <p>Loading...</p>
    if (!center) return <p>No donation center selected.</p>

    return (
        <main>
            <h1>Prepare Box for {center.name}</h1>
            <p>Address: {center.streetAddress}</p>

            <div id="box-items">
                <h2>Items in the box</h2>
            </div>

            <div id="add-item">
                <h2>Add an Item</h2>

                <label>Category</label>
                <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                >
                    <option value="">Choose a category</option>
                    {categories.map((name) => (
                        <option key={name} value={name}>{name}</option>
                    ))}
                </select>

                <label>Item</label>
                <select
                    value={selectedItemId}
                    onChange={(e) => setSelectedItemId(e.target.value)}
                    disabled={!selectedCategory}
                >
                    <option value="">Choose an item</option>
                    {items.map((item) => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                </select>

                {selectedItem && (
                    <p>Price Range: ${selectedItem.lowPrice} to ${selectedItem.highPrice}</p>
                )}

                <label>Value ($)</label>
                <input
                    type="number"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    min={selectedItem?.lowPrice}
                    max={selectedItem?.highPrice}
                    disabled={!selectedItem}
                />
            </div>
        </main>
    )
}