// tests for the Remove DonationCenter Lambda; run with: npm test (inside backend/remove-donation-center)
// uses a fake database so it runs without AWS or MySQL
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { removeDonationCenter } from './index.mjs'

// fake pool: remembers every query it gets, and pretends the center with username worcesterCenter (id 12) exists.
const fakeDb = (failOnDelete = false) => {
  const calls = []
  const deleteIds = []
  const conn = {
    beginTransaction: async () => calls.push('BEGIN'),
    commit: async () => calls.push('COMMIT'),
    rollback: async () => calls.push('ROLLBACK'),
    release: () => calls.push('RELEASE'),
    query: async (sql, params) => {
      calls.push(sql)
      deleteIds.push(params[0])
      if (failOnDelete && sql.startsWith('DELETE FROM Wishlist')) throw new Error('database went away')
      return [{ affectedRows: 1 }]
    }
  }
  return {
    calls,
    deleteIds,
    query: async (_sql, params) => [params[0] === 'worcesterCenter' ? [{ donationCenterId: 12 }] : []],
    getConnection: async () => conn
  }
}

const request = (body) => ({ body: JSON.stringify(body) })
const reply = (res) => ({ status: res.statusCode, ...JSON.parse(res.body) })

test('removes the center and everything that points to it', async () => {
  const db = fakeDb()
  const res = await removeDonationCenter(request({ username: 'worcesterCenter' }), db)
  assert.deepEqual(reply(res), { status: 200, removedDonationCenterId: '12' })
  const deletes = db.calls.filter((c) => c.startsWith('DELETE'))
  assert.deepEqual(deletes.map((c) => c.split(' ')[2]), ['BoxItems', 'Boxes', 'Wishlist', 'DonationCenters'])
  assert.deepEqual(db.deleteIds, [12, 12, 12, 12])   // every delete uses the id found from the username
  assert.equal(db.calls.at(-2), 'COMMIT')
  assert.equal(db.calls.at(-1), 'RELEASE')
})

test('missing or empty username gives 400', async () => {
  for (const body of [{}, { username: '' }, { username: '   ' }, { username: 12 }]) {
    const res = await removeDonationCenter(request(body), fakeDb())
    assert.deepEqual(reply(res), { status: 400, error: 'Username is required' })
  }
})

test('unknown center gives 400', async () => {
  const res = await removeDonationCenter(request({ username: 'nobody' }), fakeDb())
  assert.deepEqual(reply(res), { status: 400, error: 'Donation Center does not exist' })
})

test('a failed delete rolls everything back', async () => {
  console.error = () => {}   // the Lambda logs the error on purpose, it keeps the test output clean
  const db = fakeDb(true)
  const res = await removeDonationCenter(request({ username: 'worcesterCenter' }), db)
  assert.equal(res.statusCode, 500)
  assert.ok(db.calls.includes('ROLLBACK'))
  assert.ok(!db.calls.includes('COMMIT'))
  assert.equal(db.calls.at(-1), 'RELEASE')
})
