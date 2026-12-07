// Use Case: Add Category  (POST /addCategory)
// Request:  {"category": "Furniture"}
// 200:      {"categories": ["Books", "Furniture"]}
// 400:      {"error": "..."}
import mysql from 'mysql2/promise'

const MAX_NAME_LENGTH = 32 // Max length of a category name, enforced by the database schema and validated here.

// Every response carries the CORS header, errors included, otherwise the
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

// Pulls category name out of the request body, or returns null if missing/empty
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

// AddCategoryController.add: validates the name, inserts it, and returns every category.
// `db` is the mysql2 connection pool (passed in so the logic stays separate from the connection).
export const addCategory = async (event, db) => {
  const username = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (username !== 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const name = readCategoryName(event)
  if (name === null) {
    return respond(400, { error: 'Category name is missing or empty.' }, event)
  }
  if (name.length > MAX_NAME_LENGTH) {
    return respond(400, { error: `Category name must be ${MAX_NAME_LENGTH} characters or fewer.` }, event)
  }

  try {
    await db.query('INSERT INTO Categories (name) VALUES (?)', [name])
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return respond(400, { error: 'Category already exists' }, event)
    }
    console.error('addCategory insert failed:', err)
    return respond(500, { error: 'Could not add category.' }, event)
  }

  const [rows] = await db.query('SELECT name FROM Categories ORDER BY name')
  return respond(200, { categories: rows.map((row) => row.name) }, event)
}

// The pool is created on the first request and reused for subsequent requests. Helpful for performance, and also avoids the "Too many connections" error when the Lambda is invoked many times in a short period.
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

export const handler = async (event) => addCategory(event, getPool())
