// Use Case: Show Dashboard (DonationCenter)  (POST /showDonationCenterDashboard)
// Request:  {"username": "worcesterCenter"}   (the center's Cognito username, unique in DonationCenters)
// 200:      {"donationCenterId": "12", "name": "Worcester Donation Center", "totalItemCount": 18, "totalInventoryValue": 420}
// 400:      {"error": "Username is required"} or {"error": "Donation Center does not exist"}

import mysql from 'mysql2/promise'

// every response carries the CORS header, errors included, otherwise the browser reports a CORS failure instead of showing our error message
// same as Remove DonationCenter: send back the caller's address if it's one of ours (Amplify or localhost)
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
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Vary': 'Origin'
    },
    body: JSON.stringify(body)
  }
}

// gets the username out of the request body, or returns null if its missing or empty
export const readUsername = (event) => {
  let body
  try {
    body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
  } catch {
    return null
  }
  const username = body?.username
  if (typeof username !== 'string') return null
  const trimmed = username.trim()
  return trimmed === '' ? null : trimmed
}

// ShowCenterDashboardController.show: finds the center by username and adds up its inventory
// the inventory is every item in this centers completed boxes, boxes still being packed dont count yet
export const showCenterDashboard = async (event, db) => {
  const username = readUsername(event)
  if (username === null) {
    return respond(400, { error: 'Username is required' }, event)
  }

  let rows
  try {
    // LEFT JOINs so a center with no donations yet still comes back, with 0 items and 0 dollars
    ;[rows] = await db.query(
      `SELECT d.donationCenterId, d.name,
              COUNT(bi.boxItemId) AS totalItemCount,
              COALESCE(SUM(bi.value), 0) AS totalInventoryValue
       FROM DonationCenters d
       LEFT JOIN Boxes b ON b.donationCenterId = d.donationCenterId AND b.completed = TRUE
       LEFT JOIN BoxItems bi ON bi.boxId = b.boxId
       WHERE d.username = ?
       GROUP BY d.donationCenterId, d.name`,
      [username]
    )
  } catch (err) {
    console.error('showCenterDashboard failed:', err)
    return respond(500, { error: 'Could not load the dashboard.' }, event)
  }

  if (rows.length === 0) {
    return respond(400, { error: 'Donation Center does not exist' }, event)
  }

  const center = rows[0]
  return respond(200, {
    donationCenterId: String(center.donationCenterId),
    name: center.name,
    totalItemCount: Number(center.totalItemCount),
    totalInventoryValue: Number(center.totalInventoryValue)
  }, event)
}

// the pool is created on the first request and reused for later requests, which also avoids "Too many connections".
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

export const handler = async (event) => showCenterDashboard(event, getPool())
