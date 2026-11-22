// tests for the Remove DonationCenter Lambda; run with: npm test (inside backend/remove-donation-center)
// uses a fake database so it runs without AWS or MySQL
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { removeDonationCenter } from './index.mjs'

// fake pool: remembers every query it gets, and pretends center 12 exists.
const fakeDb = (failOnDelete = false) => {
  const calls = []
  const conn = {
    beginTransaction: async () => calls.push('BEGIN'),
    commit: async () => calls.push('COMMIT'),
    rollback: async () => calls.push('ROLLBACK'),
    release: () => calls.push('RELEASE'),
    query: async (sql) => {
      calls.push(sql)
      if (failOnDelete && sql.startsWith('DELETE FROM Wishlist')) throw new Error('database went away')
      return [{ affectedRows: 1 }]
    }
  }
  return {
    calls,
    query: async (_sql, params) => [params[0] === 12 ? [{ donationCenterId: 12 }] : []],
    getConnection: async () => conn
  }
}

const request = (body) => ({ body: JSON.stringify(body) })
const reply = (res) => ({ status: res.statusCode, ...JSON.parse(res.body) })

test('removes the center and everything that points to it', async () => {
  const db = fakeDb()
  const res = await removeDonationCenter(request({ donationCenterId: '12' }), db)
  assert.deepEqual(reply(res), { status: 200, removedDonationCenterId: '12' })
  const deletes = db.calls.filter((c) => c.startsWith('DELETE'))
  assert.deepEqual(deletes.map((c) => c.split(' ')[2]), ['BoxItems', 'Boxes', 'Wishlist', 'DonationCenters'])
  assert.equal(db.calls.at(-2), 'COMMIT')
  assert.equal(db.calls.at(-1), 'RELEASE')
})

test('missing or bad id gives 400', async () => {
  for (const body of [{}, { donationCenterId: 'abc' }, { donationCenterId: 0 }]) {
    const res = await removeDonationCenter(request(body), fakeDb())
    assert.deepEqual(reply(res), { status: 400, error: 'Donation Center ID is required' })
  }
})

test('unknown center gives 400', async () => {
  const res = await removeDonationCenter(request({ donationCenterId: '99' }), fakeDb())
  assert.deepEqual(reply(res), { status: 400, error: 'Donation Center does not exist' })
})

test('a failed delete rolls everything back', async () => {
  console.error = () => {}   // the Lambda logs the error on purpose, it keeps the test output clean
  const db = fakeDb(true)
  const res = await removeDonationCenter(request({ donationCenterId: '12' }), db)
  assert.equal(res.statusCode, 500)
  assert.ok(db.calls.includes('ROLLBACK'))
  assert.ok(!db.calls.includes('COMMIT'))
  assert.equal(db.calls.at(-1), 'RELEASE')
})
