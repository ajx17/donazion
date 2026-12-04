// Use Case: Search DonationCenters by Wishlist [pagination]  (GET /searchDonationCentersByWishlist?itemName=Sofa&page=1&pageSize=10)
// 200:      {"donationCenters": [{"donationCenterId": 12, "name": "Worcester Donation Center", "streetAddress": "100 Institute Rd"}],
//            "page": 1, "pageSize": 10, "totalPages": 1}
// 400:      {"error": "Item name is required"} or {"error": "Page and Page size must be positive integers"}
//           or {"error": "The requested page does not exist"}
import mysql from 'mysql2/promise'

// every response carries the CORS header, errors included, otherwise the browser reports a CORS failure instead of showing our error message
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

// turns a page or pageSize from the URL into a whole number above 0, or null; leaving it out uses the default
export const readPositiveInt = (value, defaultValue) => {
  if (value === undefined || value === '') return defaultValue
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}

// SearchByWishListController.search: finds the centers that have a matching item on their wishlist, one page at a time
// a GET has no body, so everything comes from the URL (?itemName=...&page=...&pageSize=...)
export const searchDonationCentersByWishlist = async (event, db) => {
  const query = event?.queryStringParameters || {}
  const itemName = (query.itemName || '').trim()
  if (itemName === '') {
    return respond(400, { error: 'Item name is required' }, event)
  }
  const page = readPositiveInt(query.page, 1)
  const pageSize = readPositiveInt(query.pageSize, 10)
  if (page === null || pageSize === null) {
    return respond(400, { error: 'Page and Page size must be positive integers' }, event)
  }

  // "%Sofa%" matches any item name with Sofa in it; removed items (active = FALSE) doesnt count
  const search = `%${itemName}%`
  try {
    const [counted] = await db.query(
      `SELECT COUNT(DISTINCT w.donationCenterId) AS total
       FROM Wishlist w JOIN CategoryItems ci ON ci.itemId = w.itemId
       WHERE ci.active = TRUE AND ci.name LIKE ?`, [search])
    const totalPages = Math.ceil(counted[0].total / pageSize)
    // no matches at all is just an empty list, but asking for page 3 of 2 is an error
    if (totalPages > 0 && page > totalPages) {
      return respond(400, { error: 'The requested page does not exist' }, event)
    }

    const [centers] = await db.query(
      `SELECT DISTINCT dc.donationCenterId, dc.name, dc.streetAddress
       FROM DonationCenters dc
       JOIN Wishlist w ON w.donationCenterId = dc.donationCenterId
       JOIN CategoryItems ci ON ci.itemId = w.itemId
       WHERE ci.active = TRUE AND ci.name LIKE ?
       ORDER BY dc.name, dc.donationCenterId
       LIMIT ? OFFSET ?`, [search, pageSize, (page - 1) * pageSize])

    return respond(200, { donationCenters: centers, page, pageSize, totalPages }, event)
  } catch (err) {
    console.error('searchDonationCentersByWishlist failed:', err)
    return respond(500, { error: 'Could not search donation centers.' }, event)
  }
}

// the pool is created on the first request and reused for later requests, which also avoids "Too many connections" per usual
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

export const handler = async (event) => searchDonationCentersByWishlist(event, getPool())
