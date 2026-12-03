// tests for the Show Dashboard (DonationCenter) Lambda; run with: npm test (inside backend/show-center-dashboard)
// uses a fake database so it runs without needing our AWS or MySQL
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { showCenterDashboard } from './index.mjs'

// fake pool: knows one center (worcesterCenter, id 12) and remembers the username it was asked about
const fakeDb = (rows, fail = false) => {
  const asked = []
  return {
    asked,
    query: async (_sql, params) => {
      asked.push(params[0])
      if (fail) throw new Error('database went away')
      return [params[0] === 'worcesterCenter' ? rows : []]
    }
  }
}

const request = (body) => ({ body: JSON.stringify(body) })
const reply = (res) => ({ status: res.statusCode, ...JSON.parse(res.body) })

test('shows the totals for the center', async () => {
  const db = fakeDb([{ donationCenterId: 12, name: 'Worcester Donation Center', totalItemCount: 18, totalInventoryValue: '420.5' }])
  const res = await showCenterDashboard(request({ username: ' worcesterCenter ' }), db)
  assert.deepEqual(reply(res), { status: 200, donationCenterId: '12', name: 'Worcester Donation Center', totalItemCount: 18, totalInventoryValue: 420.5 })
  assert.deepEqual(db.asked, ['worcesterCenter'])   // made the spaces trimmed here before the lookup
})

test('a center with no donations yet shows zeros', async () => {
  const db = fakeDb([{ donationCenterId: 12, name: 'Worcester Donation Center', totalItemCount: 0, totalInventoryValue: 0 }])
  const res = await showCenterDashboard(request({ username: 'worcesterCenter' }), db)
  assert.equal(reply(res).totalItemCount, 0)
  assert.equal(reply(res).totalInventoryValue, 0)
})

test('missing or empty username gives 400', async () => {
  for (const body of [{}, { username: '' }, { username: '  ' }, { username: 12 }]) {
    const res = await showCenterDashboard(request(body), fakeDb([]))
    assert.deepEqual(reply(res), { status: 400, error: 'Username is required' })
  }
})

test('unknown center gives 400', async () => {
  const res = await showCenterDashboard(request({ username: 'nobody' }), fakeDb([]))
  assert.deepEqual(reply(res), { status: 400, error: 'Donation Center does not exist' })
})

test('a database error gives 500', async () => {
  console.error = () => {}   // the Lambda logs the error on purpose, it keeps the test output clean
  const res = await showCenterDashboard(request({ username: 'worcesterCenter' }), fakeDb([], true))
  assert.equal(res.statusCode, 500)
})
