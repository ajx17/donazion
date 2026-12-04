// tests for the Search DonationCenters by Wishlist Lambda; run with: npm test (inside backend/search-centers-by-wishlist)
// uses a fake database so it runs without AWS or MySQL
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { searchDonationCentersByWishlist } from './index.mjs'

// fake pool: 3 centers match the search; it remembers each query and its params
const fakeDb = (fail = false) => {
  const centers = [
    { donationCenterId: 1, name: 'Auburn Center', streetAddress: '1 Main St' },
    { donationCenterId: 2, name: 'Boston Center', streetAddress: '2 Main St' },
    { donationCenterId: 3, name: 'Worcester Center', streetAddress: '3 Main St' }
  ]
  const calls = []
  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params })
      if (fail) throw new Error('database went away')
      if (sql.includes('COUNT(')) return [[{ total: centers.length }]]
      const [, limit, offset] = params
      return [centers.slice(offset, offset + limit)]
    }
  }
}

const request = (query) => ({ queryStringParameters: query })
const reply = (res) => ({ status: res.statusCode, ...JSON.parse(res.body) })

test('returns one page of matching centers', async () => {
  const db = fakeDb()
  const res = await searchDonationCentersByWishlist(request({ itemName: ' Sofa ', page: '2', pageSize: '2' }), db)
  assert.deepEqual(reply(res), {
    status: 200,
    donationCenters: [{ donationCenterId: 3, name: 'Worcester Center', streetAddress: '3 Main St' }],
    page: 2, pageSize: 2, totalPages: 2
  })
  assert.deepEqual(db.calls[1].params, ['%Sofa%', 2, 2])   // page 2 of size 2 skips the first 2
})

test('page and pageSize default to 1 and 10', async () => {
  const res = await searchDonationCentersByWishlist(request({ itemName: 'Sofa' }), fakeDb())
  const body = reply(res)
  assert.equal(body.donationCenters.length, 3)
  assert.deepEqual([body.page, body.pageSize, body.totalPages], [1, 10, 1])
})

test('missing item name gives 400', async () => {
  for (const query of [undefined, {}, { itemName: '' }, { itemName: '   ' }]) {
    const res = await searchDonationCentersByWishlist(request(query), fakeDb())
    assert.deepEqual(reply(res), { status: 400, error: 'Item name is required' })
  }
})

test('bad page or pageSize gives 400', async () => {
  for (const query of [{ page: '0' }, { page: '-1' }, { pageSize: 'abc' }, { page: '1.5' }]) {
    const res = await searchDonationCentersByWishlist(request({ itemName: 'Sofa', ...query }), fakeDb())
    assert.deepEqual(reply(res), { status: 400, error: 'Page and Page size must be positive integers' })
  }
})

test('a page past the last one gives 400', async () => {
  const res = await searchDonationCentersByWishlist(request({ itemName: 'Sofa', page: '3', pageSize: '2' }), fakeDb())
  assert.deepEqual(reply(res), { status: 400, error: 'The requested page does not exist' })
})

test('a database error gives 500', async () => {
  console.error = () => {}   // the Lambda logs the error on purpose, it keeps the test output clean
  const res = await searchDonationCentersByWishlist(request({ itemName: 'Sofa' }), fakeDb(true))
  assert.equal(res.statusCode, 500)
})
