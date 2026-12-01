// Extra entry point: List Categories  (GET /listCategories)
// Feeds the Organization's category list and the category picker for uploading items.
// 200: {"categories": ["Electronics", "Furniture"]}
import mysql from 'mysql2/promise'

// Every response carries the CORS header so the browser lets the page read it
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
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Vary': 'Origin'
    },
    body: JSON.stringify(body)
  }
}

export const listCategories = async (db, event) => {
  try {
    const [rows] = await db.query('SELECT name FROM Categories ORDER BY name')
    return respond(200, { categories: rows.map((row) => row.name) }, event)
  } catch (err) {
    console.error('listCategories failed:', err)
    return respond(500, { error: 'Could not load categories.' }, event)
  }
}

// Created on the first request and reused for subsequent requests. Helpful for performance, and also avoids the "Too many connections" error when the Lambda is invoked many times in a short period.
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

export const handler = async (event) => listCategories(getPool(), event)
