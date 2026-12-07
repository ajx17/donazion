// Use Case: Remove Category  (POST /removeCategory)
// Request:  {"category": "Furniture"}
// 200:      {"categories": ["Books"]}
// 400:      {"error": "Category name is missing or empty."} or {"error": "Category does not exist"}
//           or {"error": "Category could not be removed, some of its items were donated or are on a wishlist"}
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

// pulls the category name out of the request body, or returns null if its missing or empty (same as add category)
export const readCategoryName = (event) => {
  let body
  try {
    body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
  } catch {
    return null
  }
  const name = body?.category
  if (typeof name !== 'string') return null
  const trimmed = name.trim()
  return trimmed === '' ? null : trimmed
}

// RemoveCategoryController.remove: deletes the category and its items, then returns every category left
// it refuses if any of its items were donated or are on a wishlist, since those rows still point to the items
export const removeCategory = async (event, db) => {
  const username = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (username !== 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const name = readCategoryName(event)
  if (name === null) {
    return respond(400, { error: 'Category name is missing or empty.' }, event)
  }

  const conn = await db.getConnection()
  try {
    const [found] = await conn.query('SELECT name FROM Categories WHERE name = ?', [name])
    if (found.length === 0) {
      return respond(400, { error: 'Category does not exist' }, event)
    }

    // counts how many BoxItems and Wishlist rows use an item from this category
    const [used] = await conn.query(
      `SELECT
         (SELECT COUNT(*) FROM BoxItems WHERE itemId IN (SELECT itemId FROM CategoryItems WHERE category = ?)) +
         (SELECT COUNT(*) FROM Wishlist WHERE itemId IN (SELECT itemId FROM CategoryItems WHERE category = ?)) AS uses`,
      [name, name])
    if (used[0].uses > 0) {
      return respond(400, { error: 'Category could not be removed, some of its items were donated or are on a wishlist' }, event)
    }

    // items first, because CategoryItems.category points to the category; one transaction so its all or nothing
    await conn.beginTransaction()
    await conn.query('DELETE FROM CategoryItems WHERE category = ?', [name])
    await conn.query('DELETE FROM Categories WHERE name = ?', [name])
    await conn.commit()

    const [rows] = await conn.query('SELECT name FROM Categories ORDER BY name')
    return respond(200, { categories: rows.map((row) => row.name) }, event)
  } catch (err) {
    await conn.rollback()
    console.error('removeCategory failed:', err)
    return respond(500, { error: 'Could not remove category.' }, event)
  } finally {
    conn.release()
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

export const handler = async (event) => removeCategory(event, getPool())