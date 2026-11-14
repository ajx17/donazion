import { DonationCenter } from "./donationCenter"


export default function DonationCentersPage() {

    // DonationCenter array to pass Model values
    const centers : DonationCenter[] = []

    // Initialize with test Centers
    centers.push(new DonationCenter("Nick Furry Center", 1, 100))
    centers.push(new DonationCenter("Peter Sigma Center", 24, 3418))


  return (
    <main>
        <h1>Find Donation Centers</h1>
        <ul>
            {/* display the centers array with centerName / itemCount / inventoryValue */}

            {/* future implementation of key={centers.centerID} for searching or filtering */}

            {centers.map(center => (
                <li key={center.centerName} style={{ marginBottom: '12px' }}> Center Name: {center.centerName} - Item Count: {center.itemCount} items - Inventory Value: ${center.inventoryValue} </li>
            ))}
        </ul>
    </main>
  )
}