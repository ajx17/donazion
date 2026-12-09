import mysql from 'mysql2/promise'

/**
 * Incoming request: POST /listItems
 * Body: { "category": "ExampleCategory" }
 */
interface Item {
	id: number,
	name: string,
	lowPrice: number,
	highPrice: number,
}

/**
 *  Outgoing JSON body:
 *   200: { "items": [{ "id": 1, "name": "Laptop", "lowPrice": 50, "highPrice": 100 }] }
 *   400: { "error": "category is required" }
 *   500: { "error": "Could not load items." }
 */

interface ResponsePayload {
	items?: Item[],
	error?: string,
}

// Created OUTSIDE the handler so it is reused between invocations
const pool = mysql.createPool({
	host: process.env.DB_HOST!,
	port: 3306,
	user: process.env.DB_USER!,
	password: process.env.DB_PASSWORD!,
	database: process.env.DB_NAME!,
	connectionLimit: 2,
})

const ALLOWED_ORIGINS = [
	'https://staging.d1t510xexmmy5y.amplifyapp.com',
	'http://localhost:3000',
]

const respond = (statusCode: number, body: ResponsePayload, event: any) => {
	const origin = event.headers?.origin || event.headers?.Origin
	const allowOrigin = origin && ALLOWED_ORIGINS.includes(origin)
		? origin
		: ALLOWED_ORIGINS[0]

	return {
		statusCode,
		headers: {
			'Access-Control-Allow-Origin': allowOrigin,
			'Access-Control-Allow-Headers': 'Content-Type',
			'Access-Control-Allow-Methods': 'POST,OPTIONS',
			'Vary': 'Origin',
		},
		body: JSON.stringify(body),
	}
}

export const handler = async (event: any): Promise<any> => {
	let category: unknown
	try {
		const payload = typeof event.body === 'string' ? JSON.parse(event.body) : event
		category = payload?.category
	} catch {
		return respond(400, { error: 'invalid JSON body' }, event)
	}

	if (typeof category !== 'string' || category === '') {
		return respond(400, { error: 'category is required' }, event)
	}

	try {
		// Adjust table/column names to match your schema
		const [rows] = await pool.query(
			`SELECT itemId as id, name, lowPrice, highPrice
			 FROM CategoryItems
			 WHERE category = ? AND active = TRUE
			 ORDER BY name`,
			[category]
		)
		return respond(200, { items: rows as Item[] }, event)
	} catch (error) {
		console.error('listItems failed:', error)
		return respond(500, { error: 'Could not load items.' }, event)
	}
}