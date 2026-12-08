// Use Case: Edit Category Item  (POST /editCategoryItem)
// Request: {"itemId": "42", "name": "Office Chair", "lowPrice": 10, "highPrice": 30}
// 200:     {"itemId": "42", "name": "Office Chair", "lowPrice": 10, "highPrice": 30}
// 400:     {"error": "..."}
import mysql from 'mysql2/promise'

const MAX_ITEM_NAME_LENGTH = 50 // CategoryItems.name is VARCHAR(50)

const ALLOWED_ORIGINS = [
  'https://staging.d1t510xexmmy5y.amplifyapp.com',
  'http://localhost:3000',
]

export const respond = (statusCode, body, event) => {
  const origin = event?.headers?.origin || event?.headers?.Origin
  const allowOrigin = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0]

  return {
    statusCode,
    headers: {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Vary': 'Origin'
    },
    body: JSON.stringify(body)
  }
}

// Thrown for anything the user can fix (400 errors)
class EditError extends Error {}

const parseBody = (event) => {
  try {
    const body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
    return body ?? {}
  } catch {
    return {}
  }
}

const isPositiveInteger = (value) => /^\d+$/.test(String(value ?? '').trim()) && Number(value) > 0

// Turns the body into {itemId, name, lowPrice, highPrice}, or throws an EditError
export const readEdit = (body) => {
  if (!isPositiveInteger(body.itemId)) throw new EditError('Item ID must be a positive integer')
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (name === '') throw new EditError('Item name is required')
  if (name.length > MAX_ITEM_NAME_LENGTH) {
    throw new EditError(`Item name must be ${MAX_ITEM_NAME_LENGTH} characters or fewer`)
  }
  if (!isPositiveInteger(body.lowPrice) || !isPositiveInteger(body.highPrice)) {
    throw new EditError('Low and High prices must be positive integers')
  }
  const lowPrice = Number(body.lowPrice)
  const highPrice = Number(body.highPrice)
  if (lowPrice > highPrice) throw new EditError('Low price cannot exceed High price')
  return { itemId: Number(body.itemId), name, lowPrice, highPrice }
}

// EditCategoryItemController, changes the name and price range of an item still in the catalog
export const editCategoryItem = async (event, db) => {
  const username = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (username !== 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  try {
    const item = readEdit(parseBody(event))

    const [found] = await db.query('SELECT itemId FROM CategoryItems WHERE itemId = ? AND active = TRUE', [item.itemId])
    if (found.length === 0) throw new EditError('Category Item does not exist in the catalog')

    // names are unique across the whole catalog (removed items too), but keeping its own name is fine
    const [taken] = await db.query('SELECT itemId FROM CategoryItems WHERE name = ? AND itemId <> ?', [item.name, item.itemId])
    if (taken.length > 0) throw new EditError('Another category item already uses that name')

    // "AND active = TRUE" in case the item was removed after the check above
    const [result] = await db.query(
      'UPDATE CategoryItems SET name = ?, lowPrice = ?, highPrice = ? WHERE itemId = ? AND active = TRUE',
      [item.name, item.lowPrice, item.highPrice, item.itemId]
    )
    if (result.affectedRows === 0) throw new EditError('Category Item does not exist in the catalog')

    return respond(200, { ...item, itemId: String(item.itemId) }, event)
  } catch (err) {
    if (err instanceof EditError) return respond(400, { error: err.message }, event)
    if (err.code === 'ER_DUP_ENTRY') return respond(400, { error: 'Another category item already uses that name' }, event)
    console.error('editCategoryItem failed:', err)
    return respond(500, { error: 'Could not edit the category item.' }, event)
  }
}

// the pool is created on the first request and reused for later requests, which also avoids "Too many connections"
let pool
const getPool = () => {
  pool ??= mysql.createPool({
    host: process.env.DB_HOST,
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  })
  return pool
}

export const handler = async (event) => editCategoryItem(event, getPool())
