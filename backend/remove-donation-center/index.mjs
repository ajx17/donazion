// Use Case: Remove DonationCenter  (POST /removeDonationCenter)
// Request:  {"donationCenterId": "12"}
// 200:      {"removedDonationCenterId": "12"}
// 400:      {"error": "Donation Center ID is required"} or {"error": "Donation Center does not exist"}
import mysql from 'mysql2/promise'

// Every response carries the CORS header, errors included, otherwise the
// browser reports a CORS failure instead of showing our error message.
export const respond = (statusCode, body) => ({
  statusCode,
  headers: {
    'Access-Control-Allow-Origin': 'http://localhost:3000',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST,OPTIONS'
  },
  body: JSON.stringify(body)
})

// Pulls the donation center id out of the request body, or returns null if its missing or not a whole number
export const readDonationCenterId = (event) => {
  let body
  try {
    body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
  } catch {
    return null
  }
  const id = Number(body?.donationCenterId)
  if (!Number.isInteger(id) || id < 1) return null
  return id
}

// RemoveDonationCenterController.remove: this checks the center exists, then deletes it and everything that points to it
// `db` is the mysql2 connection pool (passed in so the logic stays separate from the connection)
export const removeDonationCenter = async (event, db) => {
  const id = readDonationCenterId(event)
  if (id === null) {
    return respond(400, {error: 'Donation Center ID is required'})
  }

  const [rows] = await db.query('SELECT donationCenterId FROM DonationCenters WHERE donationCenterId = ?', [id])
  if (rows.length === 0) {
    return respond(400, { error: 'Donation Center does not exist' })
  }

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
    return respond(500, { error: 'Could not remove donation center.' })
  } finally {
    conn.release()
  }

  return respond(200, { removedDonationCenterId: String(id) })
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
