// Use Case: List DonationCenters (Organization) [pagination]  (GET /listLocations?page=1&pageSize=10)
// 200: {"donationCenters": [{"donationCenterID": 12, "name": "Worcester Donation Center", "streetAddress": "100 Main Street",
//       "totalItemCount": 18, "totalInventoryValue": 420}], "page": 1, "pageSize": 10, "totalPages": 1}
// 400: {"error": "..."}
import mysql from 'mysql2/promise'

const MAX_PAGE_SIZE = 100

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
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Vary': 'Origin'
    },
    body: JSON.stringify(body)
  }
}

// Whole number above 0, or null; leaving it out uses the default
export const readPositiveInt = (value, defaultValue) => {
  if (value === undefined || value === '') return defaultValue
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}

// ListLocationsController, lists every center with the count and value of its donated items, one page at a time
export const listLocations = async (event, db) => {
  const username = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (username !== 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const query = event?.queryStringParameters || {}
  const page = readPositiveInt(query.page, 1)
  const pageSize = readPositiveInt(query.pageSize, 10)
  if (page === null || pageSize === null || pageSize > MAX_PAGE_SIZE) {
    return respond(400, { error: `Page and Page size must be positive integers (Page size at most ${MAX_PAGE_SIZE})` }, event)
  }

  try {
    const [counted] = await db.query('SELECT COUNT(*) AS total FROM DonationCenters')
    const totalPages = Math.ceil(Number(counted[0].total) / pageSize)
    // No centers is an empty list, asking past the last page isn't
    if (totalPages > 0 && page > totalPages) {
      return respond(400, { error: 'The requested page does not exist' }, event)
    }

    // LEFT JOINs so a center with no donations still shows, with 0 items and $0; only completed boxes count
    const [rows] = await db.query(
      `SELECT d.donationCenterId, d.name, d.streetAddress,
              COUNT(bi.boxItemId) AS totalItemCount,
              COALESCE(SUM(bi.value), 0) AS totalInventoryValue
       FROM DonationCenters d
       LEFT JOIN Boxes b ON b.donationCenterId = d.donationCenterId AND b.completed = TRUE
       LEFT JOIN BoxItems bi ON bi.boxId = b.boxId
       GROUP BY d.donationCenterId, d.name, d.streetAddress
       ORDER BY d.name, d.donationCenterId
       LIMIT ? OFFSET ?`, [pageSize, (page - 1) * pageSize])

    const donationCenters = rows.map((row) => ({
      donationCenterID: row.donationCenterId,
      name: row.name,
      streetAddress: row.streetAddress,
      totalItemCount: Number(row.totalItemCount),
      totalInventoryValue: Number(row.totalInventoryValue)
    }))
    return respond(200, { donationCenters, page, pageSize, totalPages }, event)
  } catch (err) {
    console.error('listLocations failed:', err)
    return respond(500, { error: 'Could not load donation centers.' }, event)
  }
}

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

export const handler = async (event) => listLocations(event, getPool())
