// tests for Remove Category and Remove Category Item on the Categories page; run with: npm test (inside frontend)
// fetch and the confirm popup are faked, so nothing is sent to AWS
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { test, expect, vi, afterEach } from 'vitest'
import CategoriesPage from './page'

// json body for a fake fetch reply
const reply = (status: number, body: object) => ({ ok: status === 200, status, json: async () => body })

// fake server. answers each route from a table. a route not in the table fails like a network error
const fakeServer = (routes: Record<string, { status: number; body: object }>) => {
  const fetchMock = vi.fn(async (url: string) => {
    const route = Object.keys(routes).find((r) => url.endsWith('/' + r))
    if (!route) throw new Error('offline')
    return reply(routes[route].status, routes[route].body)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const sentBody = (fetchMock: ReturnType<typeof fakeServer>, route: string) => {
  const call = fetchMock.mock.calls.find(([url]) => url.endsWith('/' + route)) as unknown as [string, RequestInit]
  return JSON.parse(call[1].body as string)
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('removing a category shows the categories that are left', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const fetchMock = fakeServer({
    listCategories: { status: 200, body: { categories: ['Books', 'Furniture'] } },
    removeCategory: { status: 200, body: { categories: ['Books'] } },
  })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByLabelText('Remove Furniture'))

  expect(await screen.findByText('Removed "Furniture".')).toBeTruthy()
  expect(screen.queryByLabelText('Remove Furniture')).toBeNull()
  expect(sentBody(fetchMock, 'removeCategory')).toEqual({ category: 'Furniture' })
})

test('cancelling the confirm popup does not remove the category', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false)
  const fetchMock = fakeServer({ listCategories: { status: 200, body: { categories: ['Books'] } } })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByLabelText('Remove Books'))

  expect(fetchMock).toHaveBeenCalledTimes(1) // only the list request
})

test('shows why the server refused to remove a category', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const refused = 'Category could not be removed, some of its items were donated or are on a wishlist'
  fakeServer({
    listCategories: { status: 200, body: { categories: ['Books'] } },
    removeCategory: { status: 400, body: { error: refused } },
  })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByLabelText('Remove Books'))

  expect((await screen.findByRole('alert')).textContent).toBe(refused)
  expect(screen.getByLabelText('Remove Books')).toBeTruthy() // still listed
})

test('shows a message when removing a category cannot reach the server', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.spyOn(console, 'error').mockImplementation(() => {}) // the page logs the error on purpose
  fakeServer({ listCategories: { status: 200, body: { categories: ['Books'] } } })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByLabelText('Remove Books'))

  expect((await screen.findByRole('alert')).textContent).toBe('Could not reach the server. Please try again.')
})

test('Show items lists the items, and Remove takes one off', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const fetchMock = fakeServer({
    listCategories: { status: 200, body: { categories: ['Furniture'] } },
    listItems: { status: 200, body: { items: [{ id: 1, name: 'Couch', lowPrice: 50, highPrice: 200 }, { id: 2, name: 'Chair', lowPrice: 5, highPrice: 40 }] } },
    removeCategoryItem: { status: 200, body: { removedItemId: '2' } },
  })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByText('Show items'))
  expect(await screen.findByText(/Couch \(\$50 to \$200\)/)).toBeTruthy()
  expect(sentBody(fetchMock, 'listItems')).toEqual({ category: 'Furniture' })

  fireEvent.click(screen.getByLabelText('Remove Chair'))

  await waitFor(() => expect(screen.queryByLabelText('Remove Chair')).toBeNull())
  expect(screen.getByLabelText('Remove Couch')).toBeTruthy()
  expect(sentBody(fetchMock, 'removeCategoryItem')).toEqual({ itemId: '2' })

  fireEvent.click(screen.getByText('Hide items'))
  expect(screen.queryByLabelText('Remove Couch')).toBeNull()
})

test('a category with no items says so', async () => {
  fakeServer({
    listCategories: { status: 200, body: { categories: ['Toys'] } },
    listItems: { status: 200, body: { items: [] } },
  })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByText('Show items'))

  expect(await screen.findByText('No items in Toys.')).toBeTruthy()
})

test('shows the error when an item cannot be removed', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  fakeServer({
    listCategories: { status: 200, body: { categories: ['Furniture'] } },
    listItems: { status: 200, body: { items: [{ id: 1, name: 'Couch', lowPrice: 50, highPrice: 200 }] } },
    removeCategoryItem: { status: 400, body: { error: 'Category Item does not exist in the catalog' } },
  })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByText('Show items'))
  fireEvent.click(await screen.findByLabelText('Remove Couch'))

  expect((await screen.findByRole('alert')).textContent).toBe('Category Item does not exist in the catalog')
  expect(screen.getByLabelText('Remove Couch')).toBeTruthy()
})

test('shows a message when the items cannot be loaded', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  fakeServer({ listCategories: { status: 200, body: { categories: ['Furniture'] } } })
  render(<CategoriesPage />)

  fireEvent.click(await screen.findByText('Show items'))

  expect((await screen.findByRole('alert')).textContent).toBe('Could not load items. Please try again.')
})
