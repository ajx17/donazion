'use client'
import { useRef, useEffect, useState } from 'react'
import type { LeafletMap } from 'leaflet'
import 'leaflet/styles.css'
import type { DonationCenter } from './donationCenter'

export default function DonationCenterMap({
    centers,
    externalZip,
    hideZipForm = false,
}: {
    centers: DonationCenter[]
    externalZip?: { zip: string; seq: number }
    hideZipForm?: boolean
}) {
    const mapContainer = useRef<HTMLDivElement | null>(null)
    const mapRef = useRef<LeafletMap | null>(null)
    const [readyMap, setReadyMap] = useState<LeafletMap | null>(null)
    const [zip, setZip] = useState('')
    
    useEffect(() => 
    {   
        let cancelled = false
        let cleanup: (() => void) | undefined
        
        const initializeMap = async () => {
            
            const leaflet = await import('leaflet')
            if (cancelled || !mapContainer.current) return
            console.log(leaflet)

            const map = new leaflet.LeafletMap(mapContainer.current)

            mapRef.current = map

            cleanup = () => {
                map.remove()
                mapRef.current = null
            }

            map.setView([42.2626, -71.8023], 12)

            const tiles = new leaflet.TileLayer(
                'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                
                {
                    maxZoom: 19,
	                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                }

            )
            tiles.addTo(map)

            setReadyMap(map)
            
            const sampleCenters = [
                {
                    name: 'Test Worcester Center',
                    latitude: 42.2626,
                    longitude: -71.8023
                },
                {
                    name: 'Test Shrewsbury Center',
                    latitude: 42.2959,
                    longitude: -71.7137
                }
            ]
            sampleCenters.forEach(center => {
                const marker = new leaflet.Marker([
                    center.latitude,
                    center.longitude
                    
                ])

                marker.addTo(map)
                const popup = document.createElement('span')
                popup.textContent = center.name
                marker.bindPopup(popup)
            })
        }

        initializeMap()

        return () => {
            cancelled = true
            cleanup?.()
        }

        
    
    }, [])

    useEffect(() => {
        if (!readyMap) return

        let cancelled = false
        const removeMarkers: (() => void)[] = []

        const drawMarkers = async () => {
            const leaflet = await import('leaflet')
            if (cancelled) return

            centers.forEach(center => {
                const { latitude, longitude } = center
                if (typeof latitude !== 'number' || typeof longitude !== 'number') return
                if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return

                const marker = new leaflet.Marker([latitude, longitude])
                marker.addTo(readyMap)

                const popup = document.createElement('span')
                popup.textContent = center.name
                marker.bindPopup(popup)

                removeMarkers.push(() => marker.remove())
            })
        }

        drawMarkers().catch(console.error)

        return () => {
            cancelled = true
            removeMarkers.forEach(remove => remove())
        }
    }, [readyMap, centers])

    const showMapForZip = async (rawZip: string) => {
        const postalCode = rawZip.trim()
        if (!/^\d{5}$/.test(postalCode)) return

        const url = `https://nominatim.openstreetmap.org/search?postalcode=${postalCode}&countrycodes=us&format=json&limit=1`

        try {
            const response = await fetch(url)
            if (!response.ok) throw new Error(`ZIP lookup failed: ${response.status}`)

            const results = await response.json()
            const match = results[0]
            if (!match) {
                alert('No location found for that ZIP code.')
                return
            }

            const latitude = Number(match.lat)
            const longitude = Number(match.lon)

            mapRef.current?.setView([latitude, longitude], 13)
        } catch (error) {
            console.error('Could not look up ZIP code:', error)
            alert('Could not look up that ZIP code. Please try again.')
        }
    }

    useEffect(() => {
        if (externalZip && externalZip.zip) {
            void showMapForZip(externalZip.zip)
        }
    }, [externalZip])

    const showMap = () => showMapForZip(zip)

    return (
        <div>
            {!hideZipForm && (
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center' }}>
                    <label className="form-label" htmlFor="map-zip">ZIP code:</label>
                    <input
                        id="map-zip"
                        className="form-input"
                        style={{ maxWidth: '140px' }}
                        type="text"
                        inputMode="numeric"
                        value={zip}
                        onChange={event => setZip(event.target.value)}
                    />
                    <button className="btn-primary" type="button" onClick={showMap}>Show Map</button>
                </div>
            )}

            <div
                ref={mapContainer}
                style={{ height: '380px', width: '100%', borderRadius: '6px', overflow: 'hidden' }}
            />
        </div>
    )
}