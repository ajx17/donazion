// Use Case: Upload Category Items  (POST /uploadCategoryItems)
// Request: {"category": "Furniture", "fileName": "items.csv",
//           "csv": "name,lowPrice,highPrice\nCouch,50,200\nChair,5,40"}
// 200:     {"category": "Furniture", "items": ["Couch", "Chair"]}
// 400:     {"error": "..."}   nothing is saved if any row is wrong
import mysql from 'mysql2/promise'

const MAX_ITEM_NAME_LENGTH = 50 // CategoryItems.name is VARCHAR(50)
const MAX_ROWS = 1000
const HEADER = ['name', 'lowprice', 'highprice']

// Every response carries the CORS header so the browser lets the page read errors too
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

// Thrown for anything the user can fix (400 errors)
class UploadError extends Error {}

const parseBody = (event) => {
  try {
    const body = typeof event?.body === 'string' ? JSON.parse(event.body) : event?.body
    return body ?? {}
  } catch {
    return {}
  }
}

// Splits CSV text into rows of fields. Handles quoted fields, so "Chair, folding" stays one name.
export const parseCsv = (text) => {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (ch === '"') inQuotes = false
      else field += ch
    } else if (ch === '"') inQuotes = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += ch
  }
  if (inQuotes) throw new UploadError('file has incorrect format: a quote is never closed')
  row.push(field)
  rows.push(row)

  // Ignore blank lines (including a trailing newline at the end of the file)
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''))
}

const isPositiveInteger = (value) => /^\d+$/.test(value) && Number(value) > 0

// Turns the CSV into [{name, lowPrice, highPrice}], or throws an UploadError naming the bad row
export const readItems = (csv) => {
  const rows = parseCsv(csv.replace(/^﻿/, '')) // strip the byte-order mark Excel automatically adds
  const header = (rows.shift() ?? []).map((h) => h.trim().toLowerCase())
  if (header.join(',') !== HEADER.join(',')) {
    throw new UploadError('file has incorrect format: the first line must be name,lowPrice,highPrice')
  }
  if (rows.length === 0) throw new UploadError('file has incorrect format: there are no items under the header')
  if (rows.length > MAX_ROWS) throw new UploadError(`file has incorrect format: at most ${MAX_ROWS} items per file`)

  const seen = new Map()
  return rows.map((fields, index) => {
    const line = index + 2 // +2 because the header is line 1 and index is 0-based
    if (fields.length !== 3) {
      throw new UploadError(`Line ${line}: expected 3 values (name, lowPrice, highPrice) but found ${fields.length}`)
    }
    const [name, low, high] = fields.map((f) => f.trim())
    if (name === '') throw new UploadError(`Line ${line}: Item name is required`)
    if (name.length > MAX_ITEM_NAME_LENGTH) {
      throw new UploadError(`Line ${line}: Item name must be ${MAX_ITEM_NAME_LENGTH} characters or fewer`)
    }
    if (!isPositiveInteger(low) || !isPositiveInteger(high)) {
      throw new UploadError(`Line ${line}: Low and High prices must be positive integers`)
    }
    if (Number(low) > Number(high)) throw new UploadError(`Line ${line}: Low price cannot exceed High price`)

    const key = name.toLowerCase() // the database is case-insensitive, so "Chair" and "chair" are the same item
    if (seen.has(key)) throw new UploadError(`Line ${line}: "${name}" is already on line ${seen.get(key)}`)
    seen.set(key, line)

    return { name, lowPrice: Number(low), highPrice: Number(high) }
  })
}

// UploadCategoryItemsController, validates the category and file, then adds every item or none
export const uploadCategoryItems = async (event, db) => {
  const username = event.requestContext?.authorizer?.claims?.['cognito:username'] // id token
  if (username !== 'donazion') {
    return respond(401, { error: 'Unauthorized' }, event)
  }

  const body = parseBody(event)
  const category = typeof body.category === 'string' ? body.category.trim() : ''
  const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : ''

  try {
    if (category === '') throw new UploadError('Category name is missing or empty.')
    if (!fileName.toLowerCase().endsWith('.csv')) throw new UploadError('file is not .csv')
    if (typeof body.csv !== 'string' || body.csv.trim() === '') throw new UploadError('file has incorrect format: the file is empty')

    const items = readItems(body.csv)

    const [categoryRows] = await db.query('SELECT name FROM Categories WHERE name = ?', [category])
    if (categoryRows.length === 0) throw new UploadError('Category does not exist')
    const categoryName = categoryRows[0].name

    // Names are unique across the whole catalog, not just this category
    const [taken] = await db.query('SELECT name FROM CategoryItems WHERE name IN (?)', [items.map((i) => i.name)])
    if (taken.length > 0) {
      throw new UploadError(`Already in the catalog: ${taken.map((r) => r.name).join(', ')}`)
    }

    // One INSERT for every row: MySQL saves all of them or none of them
    await db.query(
      'INSERT INTO CategoryItems (name, category, lowPrice, highPrice) VALUES ?',
      [items.map((i) => [i.name, categoryName, i.lowPrice, i.highPrice])]
    )
    return respond(200, { category: categoryName, items: items.map((i) => i.name) }, event)
  } catch (err) {
    if (err instanceof UploadError) return respond(400, { error: err.message }, event)
    if (err.code === 'ER_DUP_ENTRY') return respond(400, { error: 'An item in the file is already in the catalog' }, event)
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return respond(400, { error: 'Category does not exist' }, event)
    console.error('uploadCategoryItems failed:', err)
    return respond(500, { error: 'Could not upload items.' }, event)
  }
}

// Created on the first request and reuses the Lambda connection for subsequent requests. Helpful for performance, and also avoids the "Too many connections" error when the Lambda is invoked many times in a short period.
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

export const handler = async (event) => uploadCategoryItems(event, getPool())
