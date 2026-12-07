import mysql from 'mysql2/promise'

const ALLOWED_ORIGINS = [
  'https://staging.d1t510xexmmy5y.amplifyapp.com',
  'http://localhost:3000'
]

function respond(statusCode, body, event) {
  const origin = event?.headers?.origin ?? event?.headers?.Origin
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]

  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': allowOrigin,
      Vary: 'Origin'
    },
    body: JSON.stringify(body)
  }
}

function readItemId(event) {
  try {
    const body = typeof event?.body === 'string'
      ? JSON.parse(event.body)
      : event?.body

    const itemId = body?.itemId
    return Number.isSafeInteger(itemId) && itemId > 0 ? itemId : null
  } catch {
    return null
  }
}

export async function addWishlistItem(event, db) {
  const username = event?.requestContext?.authorizer?.claims?.['cognito:username']
  if (!username) {
    return respond(400, { error: 'Sign in as a donation center first.' }, event)
  }

  const itemId = readItemId(event)
  if (itemId === null) {
    return respond(400, { error: 'Item ID must be a positive integer.' }, event)
  }

  try {
    const [result] = await db.execute(`
      INSERT INTO Wishlist (donationCenterId, itemId)
      SELECT dc.donationCenterId, ci.itemId
      FROM DonationCenters AS dc
      JOIN CategoryItems AS ci ON ci.itemId = ? AND ci.active = TRUE
      WHERE dc.username = ?
    `, [itemId, username])

    if (result.affectedRows === 0) {
      return respond(400, { error: 'Donation center or active item was not found.' }, event)
    }

    return respond(200, { itemId }, event)
    
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return respond(400, { error: 'This item is already on your wishlist.' }, event)
    }

    console.error('addWishlistItem failed:', error)
    return respond(500, { error: 'Could not add the wishlist item.' }, event)
  }
}

export async function listWishlistItems(event, db) {
  const username = event?.requestContext?.authorizer?.claims?.['cognito:username']
  if (!username) return respond(401, { error: 'Sign in as a donation center first.' }, event)

  try {
    const [items] = await db.execute(`
      SELECT ci.itemId AS id, ci.name, ci.category
      FROM DonationCenters AS dc
      JOIN Wishlist AS w ON w.donationCenterId = dc.donationCenterId
      JOIN CategoryItems AS ci ON ci.itemId = w.itemId
      WHERE dc.username = ?
      ORDER BY ci.category, ci.name, ci.itemId
    `, [username])
    return respond(200, { items }, event)
  } catch (error) {
    console.error('listWishlistItems failed:', error)
    return respond(500, { error: 'Could not load the wish list.' }, event)
  }
}

export async function removeWishlistItem(event, db) {
  const username = event?.requestContext?.authorizer?.claims?.['cognito:username']
  if (!username) return respond(401, { error: 'Sign in as a donation center first.' }, event)

  const itemId = readItemId(event)
  if (itemId === null) {
    return respond(400, { error: 'Item ID must be a positive integer.' }, event)
  }

  try {
    await db.execute(`
      DELETE w FROM Wishlist AS w
      JOIN DonationCenters AS dc ON dc.donationCenterId = w.donationCenterId
      WHERE dc.username = ? AND w.itemId = ?
    `, [username, itemId])
    return respond(200, { itemId }, event)
  } catch (error) {
    console.error('removeWishlistItem failed:', error)
    return respond(500, { error: 'Could not remove the wishlist item.' }, event)
  }
}

let pool

function getPool() {
  pool ??= mysql.createPool({
    host: process.env.DB_HOST,
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  })

  return pool
}

export const handler = async (event) => addWishlistItem(event, getPool())
export const listHandler = async (event) => listWishlistItems(event, getPool())
export const removeHandler = async (event) => removeWishlistItem(event, getPool())
