'use client'

import { useRef, useEffect } from 'react'
import 'leaflet/styles.css'

export default function DonationCenterMap() {
    const mapContainer = useRef<HTMLDivElement | null>(null)
    
    useEffect(() => 
    {   
        let cancelled = false
        let cleanup: (() => void) | undefined
        
        const initializeMap = async () => {
            
            const leaflet = await import('leaflet')
            if (cancelled || !mapContainer.current) return
            console.log(leaflet)

            const map = new leaflet.LeafletMap(mapContainer.current)

            cleanup = () => {
                map.remove()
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

    return (
        <div
            ref={mapContainer}
            style={{ height: '400px', width: '100%', maxWidth: '600px'}}
        />
    )
}