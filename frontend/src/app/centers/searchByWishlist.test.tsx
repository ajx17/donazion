// tests for the wishlist search box; run with: npm test (inside frontend)
// fetch is faked, so nothing is sent to AWS
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { test, expect, vi, afterEach } from 'vitest'
import SearchByWishlist from './searchByWishlist'

const center = (id: number, name: string) => ({ donationCenterId: id, name, streetAddress: id + ' Main St' })

// makes fetch answer once with this status and JSON body
const answer = (status: number, body: object) =>
    vi.fn().mockResolvedValue({ ok: status === 200, status, json: async () => body })

const searchFor = (item: string) => {
    fireEvent.change(screen.getByPlaceholderText('e.g. Sofa'), { target: { value: item } })
    fireEvent.click(screen.getByText('Search'))
}

afterEach(() => vi.unstubAllGlobals())

test('shows the centers that want the item, and picking one calls onSelect', async () => {
    const fetchMock = answer(200, { donationCenters: [center(1, 'Auburn'), center(2, 'Worcester')], page: 1, pageSize: 5, totalPages: 1 })
    vi.stubGlobal('fetch', fetchMock)
    const onSelect = vi.fn()
    render(<SearchByWishlist onSelect={onSelect} />)

    searchFor(' Sofa ')
    fireEvent.click(await screen.findByText('Center Name: Worcester - Address: 2 Main St'))

    expect(onSelect).toHaveBeenCalledWith(center(2, 'Worcester'))
    expect(fetchMock.mock.calls[0][0]).toContain('?itemName=Sofa&page=1&pageSize=5')
    expect(screen.getByText('Page 1 of 1')).toBeTruthy()
})

test('Next asks for the next page of the same search', async () => {
    const fetchMock = answer(200, { donationCenters: [center(1, 'Auburn')], page: 1, pageSize: 5, totalPages: 2 })
    vi.stubGlobal('fetch', fetchMock)
    render(<SearchByWishlist onSelect={vi.fn()} />)

    searchFor('Sofa')
    await screen.findByText('Page 1 of 2')
    fireEvent.change(screen.getByPlaceholderText('e.g. Sofa'), { target: { value: 'Lamp' } })   // typing again doesn't change the paging
    fireEvent.click(screen.getByText('Next'))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    expect(fetchMock.mock.calls[1][0]).toContain('?itemName=Sofa&page=2&pageSize=5')
})

test('no matches says so', async () => {
    vi.stubGlobal('fetch', answer(200, { donationCenters: [], page: 1, pageSize: 5, totalPages: 0 }))
    render(<SearchByWishlist onSelect={vi.fn()} />)

    searchFor('Piano')
    expect(await screen.findByText('No donation centers have Piano on their wishlist.')).toBeTruthy()
})

test('shows the error the server sends back', async () => {
    vi.stubGlobal('fetch', answer(400, { error: 'The requested page does not exist' }))
    render(<SearchByWishlist onSelect={vi.fn()} />)

    searchFor('Sofa')
    expect((await screen.findByRole('alert')).textContent).toBe('The requested page does not exist')
})

test('shows a message when the request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})   // the component logs the error on purpose
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    render(<SearchByWishlist onSelect={vi.fn()} />)

    searchFor('Sofa')
    expect((await screen.findByRole('alert')).textContent).toBe('Could not search donation centers. Please try again.')
})
