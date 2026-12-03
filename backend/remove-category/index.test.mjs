// tests for the Remove Category Lambda; run with: npm test (inside backend/remove-category)
// uses a fake database so it runs without AWS or MySQL
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { removeCategory } from './index.mjs'

// fake pool: the categories are Books and Furniture; `uses` is how many donated/wishlist rows point to the categorys items
const fakeDb = ({ uses = 0, fail = false } = {}) => {
  const categories = ['Books', 'Furniture']
  const calls = []
  const conn = {
    query: async (sql, params) => {
      calls.push(sql)
      if (fail && sql.startsWith('DELETE FROM Categories')) throw new Error('database went away')
      if (sql.startsWith('SELECT name FROM Categories WHERE')) {
        return [categories.filter((c) => c === params[0]).map((c) => ({ name: c }))]
      }
      if (sql.includes('AS uses')) return [[{ uses }]]
      if (sql.startsWith('DELETE FROM Categories')) categories.splice(categories.indexOf(params[0]), 1)
      if (sql.startsWith('SELECT name FROM Categories ORDER')) return [categories.map((c) => ({ name: c }))]
      return [{}]
    },
    beginTransaction: async () => calls.push('BEGIN'),
    commit: async () => calls.push('COMMIT'),
    rollback: async () => calls.push('ROLLBACK'),
    release: () => calls.push('RELEASE')
  }
  return { calls, getConnection: async () => conn }
}

const request = (body) => ({ body: JSON.stringify(body) })
const reply = (res) => ({ status: res.statusCode, ...JSON.parse(res.body) })

test('removes the category and its items, and returns the categories left', async () => {
  const db = fakeDb()
  const res = await removeCategory(request({ category: ' Furniture ' }), db)
  assert.deepEqual(reply(res), { status: 200, categories: ['Books'] })
  const deleteItems = db.calls.findIndex((sql) => sql.startsWith('DELETE FROM CategoryItems'))
  const deleteCategory = db.calls.findIndex((sql) => sql.startsWith('DELETE FROM Categories'))
  assert.ok(db.calls.indexOf('BEGIN') < deleteItems && deleteItems < deleteCategory)   // items go first, inside the transaction
  assert.ok(db.calls.includes('COMMIT') && db.calls.includes('RELEASE'))
})

test('missing or empty category name gives 400', async () => {
  for (const body of [{}, { category: '' }, { category: '   ' }, { category: 5 }]) {
    const res = await removeCategory(request(body), fakeDb())
    assert.deepEqual(reply(res), { status: 400, error: 'Category name is missing or empty.' })
  }
})

test('a category that does not exist gives 400', async () => {
  const res = await removeCategory(request({ category: 'Toys' }), fakeDb())
  assert.deepEqual(reply(res), { status: 400, error: 'Category does not exist' })
})

test('a category with donated or wishlisted items is not removed', async () => {
  const db = fakeDb({ uses: 2 })
  const res = await removeCategory(request({ category: 'Books' }), db)
  assert.equal(res.statusCode, 400)
  assert.ok(!db.calls.some((sql) => sql.startsWith('DELETE')))   // nothing was deleted
  assert.ok(db.calls.includes('RELEASE'))
})

test('a database error rolls back and gives 500', async () => {
  console.error = () => {}   // the Lambda logs the error on purpose, it keeps the test output clean
  const db = fakeDb({ fail: true })
  const res = await removeCategory(request({ category: 'Books' }), db)
  assert.equal(res.statusCode, 500)
  assert.ok(db.calls.includes('ROLLBACK') && db.calls.includes('RELEASE'))
})
