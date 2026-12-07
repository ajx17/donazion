// Use Case: Remove Category Item  (POST /removeCategoryItem)
// Request:  {"itemId": "42"}
// 200:      {"removedItemId": "42"}
// 400:      {"error": "Item ID must be a positive integer"} or {"error": "Category Item does not exist in the catalog"}
import mysql from 'mysql2/promise'

// every response carries the CORS header, errors included, otherwise the
// browser reports a CORS failure instead of showing our error message.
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

// pulls the item id out of the request body, or returns null if its missing or not a whole number above 0
export const readItemId = (event) => {
  let body
  try {
    body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
  } catch {
    return null
  }
  const id = Number(body?.itemId)
  if (!Number.isInteger(id) || id < 1) return null
  return id
}

// RemoveCategoryItemController.remove: takes the item out of the catalog
// The row isnt deleted, just marked inactive, so items already donated or on a wish list keep their name and category
export const removeCategoryItem = async (event, db) => {
  const username = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (username !== 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const id = readItemId(event)
  if (id === null) {
    return respond(400, { error: 'Item ID must be a positive integer' }, event)
  }

  let result
  try {
    // "AND active = TRUE" so removing the same item twice says it's not in the catalog anymore
    ;[result] = await db.query('UPDATE CategoryItems SET active = FALSE WHERE itemId = ? AND active = TRUE', [id])
  } catch (err) {
    console.error('removeCategoryItem failed:', err)
    return respond(500, { error: 'Could not remove the category item.' }, event)
  }

  // affectedRows is how many rows the UPDATE changed: 0 means no active item had that id
  if (result.affectedRows === 0) {
    return respond(400, { error: 'Category Item does not exist in the catalog' }, event)
  }

  return respond(200, { removedItemId: String(id) }, event)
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

export const handler = async (event) => removeCategoryItem(event, getPool())
