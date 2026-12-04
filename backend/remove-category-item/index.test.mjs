// tests for the Remove Category Item Lambda; run with: npm test (inside backend/remove-category-item)
// uses a fake database so it runs without AWS or MySQL
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { removeCategoryItem } from './index.mjs'

// fake pool: item 42 is active in the catalog, every other id is not; it remembers each query it gets
const fakeDb = (fail = false) => {
  const calls = []
  return {
    calls,
    query: async (sql, params) => {
      calls.push({ sql, params })
      if (fail) throw new Error('database went away')
      return [{ affectedRows: params[0] === 42 ? 1 : 0 }]
    }
  }
}

const request = (body) => ({ body: JSON.stringify(body) })
const reply = (res) => ({ status: res.statusCode, ...JSON.parse(res.body) })

test('removes the item by marking it inactive', async () => {
  const db = fakeDb()
  const res = await removeCategoryItem(request({ itemId: '42' }), db)
  assert.deepEqual(reply(res), { status: 200, removedItemId: '42' })
  assert.ok(db.calls[0].sql.startsWith('UPDATE CategoryItems SET active = FALSE'))   // not a DELETE
  assert.deepEqual(db.calls[0].params, [42])
})

test('missing or bad item id gives 400', async () => {
  for (const body of [{}, { itemId: '' }, { itemId: 'abc' }, { itemId: 0 }, { itemId: -3 }, { itemId: 1.5 }]) {
    const res = await removeCategoryItem(request(body), fakeDb())
    assert.deepEqual(reply(res), { status: 400, error: 'Item ID must be a positive integer' })
  }
})

test('an item that is not in the catalog gives 400', async () => {
  const res = await removeCategoryItem(request({ itemId: 99 }), fakeDb())
  assert.deepEqual(reply(res), { status: 400, error: 'Category Item does not exist in the catalog' })
})

test('a database error gives 500', async () => {
  console.error = () => {}   // the Lambda logs the error on purpose, it keeps the test output clean
  const res = await removeCategoryItem(request({ itemId: 42 }), fakeDb(true))
  assert.equal(res.statusCode, 500)
})