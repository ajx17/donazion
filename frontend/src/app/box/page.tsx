'use client'

import { useEffect, useState } from 'react'
import { DonationCenter } from '../centers/donationCenter'
import { boxItem, Model } from './boxItem'
import { instance } from './../aws'
import CompleteDonation from './complete-donation'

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

    if (!loaded) return <p>Loading...</p>
    if (!center) return <p>No donation center selected.</p>

    return (
        <main>
            <h1>Prepare Box for {center.name}</h1>
            <p>Address: {center.streetAddress}</p>

            <div id="box-items">
                <h2>Items in the box</h2>
                {box.boxItems.length === 0 ? (
                    <p>No items yet.</p>
                ) : (
                    <>
                        <ul>
                            {box.boxItems.map((entry, index) => (
                                <li key={index}>
                                    {entry.item} ({entry.category}): ${entry.price}
                                </li>
                            ))}
                        </ul>
                        <p>Total value: ${boxTotal}</p>
                    </>
                )}
            </div>

            <CompleteDonation
                donationCenterId={center.donationCenterId}
                boxItems={box.boxItems}
                onCompleted={() => updateBox([])}
            />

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

                <button type="button" onClick={addToBox} disabled={!canAdd}>
                    Add to box
                </button>
            </div>
        </main>
    )
}