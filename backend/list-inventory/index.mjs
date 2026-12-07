// Use Case: List Inventory [pagination]  (GET /listInventory?donationCenterId=12&category=Furniture&page=1&pageSize=10)
// category is optional, leave it out to list every category
// 200: {"donationCenterID": 12, "category": "Furniture",
//       "items": [{"boxItemID": 30, "itemId": 42, "name": "Sofa", "category": "Furniture", "value": 120}],
//       "page": 1, "pageSize": 10, "totalPages": 1}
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
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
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

// ListInventoryController, lists the items in this center's completed boxes, one page at a time
export const listInventory = async (event, db) => {
  const authUsername = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (!authUsername) {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const query = event?.queryStringParameters || {}

  const donationCenterId = readPositiveInt(query.donationCenterId, null)
  if (donationCenterId === null) {
    return respond(400, { error: 'donationCenterID is missing or not a whole number.' }, event)
  }

  const [owned] = await db.query(
    'SELECT donationCenterId FROM DonationCenters WHERE donationCenterId = ? AND username = ?',
    [donationCenterId, authUsername]
  )
  if (owned.length === 0) {
    return respond(401, { error: 'Unauthorized' }, event)
  }
  const category = query.category === undefined ? null : query.category.trim()
  if (category === '') return respond(400, { error: 'Category is missing.' }, event)

  const page = readPositiveInt(query.page, 1)
  const pageSize = readPositiveInt(query.pageSize, 10)
  if (page === null || pageSize === null || pageSize > MAX_PAGE_SIZE) {
    return respond(400, { error: `Page and Page size must be positive integers (Page size at most ${MAX_PAGE_SIZE})` }, event)
  }

  // Only completed boxes count as inventory
  const where = 'WHERE b.donationCenterId = ? AND b.completed = TRUE' + (category ? ' AND ci.category = ?' : '')
  const params = category ? [donationCenterId, category] : [donationCenterId]

  try {
    const [centers] = await db.query('SELECT donationCenterId FROM DonationCenters WHERE donationCenterId = ?', [donationCenterId])
    if (centers.length === 0) return respond(400, { error: 'Donation Center does not exist' }, event)

    const [counted] = await db.query(
      `SELECT COUNT(*) AS total
       FROM BoxItems bi
       JOIN Boxes b ON b.boxId = bi.boxId
       JOIN CategoryItems ci ON ci.itemId = bi.itemId
       ${where}`, params)
    const totalPages = Math.ceil(Number(counted[0].total) / pageSize)
    // An empty inventory is fine, asking past the last page isn't
    if (totalPages > 0 && page > totalPages) {
      return respond(400, { error: 'The requested page does not exist' }, event)
    }

    const [items] = await db.query(
      `SELECT bi.boxItemId AS boxItemID, ci.itemId, ci.name, ci.category, bi.value
       FROM BoxItems bi
       JOIN Boxes b ON b.boxId = bi.boxId
       JOIN CategoryItems ci ON ci.itemId = bi.itemId
       ${where}
       ORDER BY ci.category, ci.name, bi.boxItemId
       LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize])

    return respond(200, { donationCenterID: donationCenterId, category, items, page, pageSize, totalPages }, event)
  } catch (err) {
    console.error('listInventory failed:', err)
    return respond(500, { error: 'Could not load inventory.' }, event)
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

export const handler = async (event) => listInventory(event, getPool())
