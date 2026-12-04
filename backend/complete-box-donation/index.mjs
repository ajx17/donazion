// Use Case: Complete Box Donation  (POST /completeBoxDonation)
// Request: {"donationCenterId": 12, "items": [{"itemId": 42, "value": 120}]}
// 200:     {"boxID": 4, "donationCenterID": 12, "name": "Worcester Donation Center", "streetAddress": "100 Main Street",
//           "completedOn": "2026-12-04T15:00:00.000Z",
//           "items": [{"boxItemID": 30, "name": "Sofa", "category": "Furniture", "value": 120}], "total": 120}
// 400:     {"error": "..."}   nothing is saved if any item is wrong
import mysql from 'mysql2/promise'

const MAX_ITEMS = 100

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

// Thrown for anything the user can fix (400 errors)
class DonationError extends Error {}

const parseBody = (event) => {
  try {
    const body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
    return body ?? {}
  } catch {
    return {}
  }
}

// Accepts 42 or "42", returns null for anything that isn't a positive whole number
const toId = (value) => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return Number.isInteger(n) && n > 0 ? n : null
}

const toValue = (value) => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null
}

// Checks the shape of the request, or throws a DonationError naming the bad item
export const readBox = (body) => {
  const donationCenterId = toId(body.donationCenterId)
  if (donationCenterId === null) throw new DonationError('donationCenterID is missing or not a whole number')
  if (!Array.isArray(body.items) || body.items.length === 0) throw new DonationError('Box is empty')
  if (body.items.length > MAX_ITEMS) throw new DonationError(`A box can hold at most ${MAX_ITEMS} items`)

  const items = body.items.map((item, index) => {
    const itemId = toId(item?.itemId)
    if (itemId === null) throw new DonationError(`Item ${index + 1}: itemID is missing or not a whole number`)
    const value = toValue(item?.value)
    if (value === null) throw new DonationError(`Item ${index + 1}: value must be a positive number`)
    return { itemId, value }
  })
  return { donationCenterId, items }
}

// Every item must still be in the catalog and valued inside its price range
export const checkItems = (items, catalogRows) => {
  const catalog = new Map(catalogRows.map((row) => [row.itemId, row]))
  items.forEach((item, index) => {
    const entry = catalog.get(item.itemId)
    if (!entry || !entry.active) throw new DonationError(`Item ${index + 1}: no longer in the catalog`)
    if (item.value < entry.lowPrice || item.value > entry.highPrice) {
      throw new DonationError(`Item ${index + 1}: ${entry.name} must be valued between $${entry.lowPrice} and $${entry.highPrice}`)
    }
  })
}

// CompleteBoxDonationController, checks the box, then saves it and its items as one completed donation
export const completeBoxDonation = async (event, db) => {
  let conn
  try {
    const { donationCenterId, items } = readBox(parseBody(event))

    const [centers] = await db.query(
      'SELECT donationCenterId, name, streetAddress FROM DonationCenters WHERE donationCenterId = ?',
      [donationCenterId]
    )
    if (centers.length === 0) throw new DonationError('Donation Center does not exist')

    const [catalogRows] = await db.query(
      'SELECT itemId, name, lowPrice, highPrice, active FROM CategoryItems WHERE itemId IN (?)',
      [[...new Set(items.map((i) => i.itemId))]]
    )
    checkItems(items, catalogRows)

    // Box and items are saved together or not at all
    conn = await db.getConnection()
    await conn.beginTransaction()
    const [box] = await conn.query(
      'INSERT INTO Boxes (donationCenterId, completed, completedOn) VALUES (?, TRUE, NOW())',
      [donationCenterId]
    )
    const boxId = box.insertId
    await conn.query(
      'INSERT INTO BoxItems (boxId, itemId, value) VALUES ?',
      [items.map((i) => [boxId, i.itemId, i.value])]
    )
    const [[saved]] = await conn.query('SELECT completedOn FROM Boxes WHERE boxId = ?', [boxId])
    const [boxItems] = await conn.query(
      `SELECT bi.boxItemId AS boxItemID, ci.name, ci.category, bi.value
       FROM BoxItems bi JOIN CategoryItems ci ON ci.itemId = bi.itemId
       WHERE bi.boxId = ? ORDER BY bi.boxItemId`,
      [boxId]
    )
    await conn.commit()

    const total = Math.round(boxItems.reduce((sum, i) => sum + i.value, 0) * 100) / 100
    return respond(200, {
      boxID: boxId,
      donationCenterID: centers[0].donationCenterId,
      name: centers[0].name,
      streetAddress: centers[0].streetAddress,
      completedOn: saved.completedOn,
      items: boxItems,
      total
    }, event)
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {})
    if (err instanceof DonationError) return respond(400, { error: err.message }, event)
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return respond(400, { error: 'Donation Center or item no longer exists' }, event)
    console.error('completeBoxDonation failed:', err)
    return respond(500, { error: 'Could not complete donation.' }, event)
  } finally {
    conn?.release()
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

export const handler = async (event) => completeBoxDonation(event, getPool())
