export default function OrganizationDashboardPage() {
    const totals = {
        donationCenters: 12,
        categories: 20,
        categoryItems: 67
    }

    return (
        <main>
            <h1>Organization Dashboard</h1>
            <p>Donation centers: {totals.donationCenters}</p>
            <p>Categories: {totals.categories}</p>
            <p>Category items: {totals.categoryItems}</p>
        </main>
    )
}