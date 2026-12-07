// Use Case: Remove DonationCenter  (POST /removeDonationCenter)
// Request:  {"username": "worcesterCenter"}   (the center's Cognito username, unique in DonationCenters)
// 200:      {"removedDonationCenterId": "12"}
// 400:      {"error": "Username is required"} or {"error": "Donation Center does not exist"}
import mysql from 'mysql2/promise'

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

// Pulls the username out of the request body, or returns null if its missing or empty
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

// RemoveDonationCenterController.remove: this checks the center exists, then deletes it and everything that points to it
// `db` is the mysql2 connection pool (passed in so the logic stays separate from the connection)
export const removeDonationCenter = async (event, db) => {
  const authUsername = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (!authUsername || authUsername === 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const username = readUsername(event)
  if (username === null) {
    return respond(400, {error: 'Username is required'}, event)
  }
  if (username !== authUsername) {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  // look up the center's id from its username, the deletes below all use the id
  const [rows] = await db.query('SELECT donationCenterId FROM DonationCenters WHERE username = ?', [username])
  if (rows.length === 0) {
    return respond(400, { error: 'Donation Center does not exist' }, event)
  }
  const id = rows[0].donationCenterId

  // the deletes run in one transaction so the center is either fully removed or not touched at all
  // rows that point to the center have to go before the center itself for this
  const conn = await db.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query('DELETE FROM BoxItems WHERE boxId IN (SELECT boxId FROM Boxes WHERE donationCenterId = ?)', [id])
    await conn.query('DELETE FROM Boxes WHERE donationCenterId = ?', [id])
    await conn.query('DELETE FROM Wishlist WHERE donationCenterId = ?', [id])
    await conn.query('DELETE FROM DonationCenters WHERE donationCenterId = ?', [id])
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    console.error('removeDonationCenter failed:', err)
    return respond(500, { error: 'Could not remove donation center.' }, event)
  } finally {
    conn.release()
  }

  return respond(200, { removedDonationCenterId: String(id) }, event)
}

// The pool is created on the first request and reused for later requests, which also avoids the "too many connections" error thing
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

export const handler = async (event) => removeDonationCenter(event, getPool())
