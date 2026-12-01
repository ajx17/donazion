'use client'
import { useRef, useEffect, useState } from 'react'
import type { LeafletMap } from 'leaflet'
import 'leaflet/styles.css'

export default function DonationCenterMap() {
    const mapContainer = useRef<HTMLDivElement | null>(null)
    const mapRef = useRef<LeafletMap | null>(null)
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

    const showMap = () => {
        if (zip.trim() === '01609') {
            mapRef.current?.setView([42.28, -71.83], 11)
        }
    }

    return (
        <div>
            <label htmlFor="map-zip">ZIP code: </label>
            <input id="map-zip" type="text" inputMode="numeric" value={zip} onChange={event => setZip(event.target.value)} />
            <button type="button" onClick={showMap}>Show Map</button>

            <div
                ref={mapContainer}
                style={{ height: '400px', width: '100%', maxWidth: '600px'}}
            />
        </div>
    )
}