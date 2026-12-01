import mysql from 'mysql2'

/**
 * Incoming JSON payload:
 *
 * {
 *      "centerName" : "ExampleCenter"
 *      "streetAddress" : "123 Example St"
 *      "GpsLongitude" : "123"
 *      "GpsLatitude" : "321"
 * 		"username" : "example"
 * }
 */
interface RequestPayload {
	centerName: string,
	streetAddress: string,
	gpsLongitude: number,
	gpsLatitude: number,
	username: string,
}

/**
 * Outgoing JSON payload:
 *
 * { "statusCode" : 200 | 400,
 *   on success:
 *      will have "centerName" : "ExampleCenter"
				will have "streetAddress" : "123 Example St"
				will have "GpsLongitude" : "123"
				will have "GpsLatitude" : "321"
 *   on failure:
 *      will have "error" : "e" on failure
 * }
 */
interface ResponsePayload {
	statusCode: number,        // always exists
	centerName? : string,
	streetAddress?: string,
	gpsLongitude?: number,
	gpsLatitude?: number,
	username?: string,
	error?: string
}

// specify credentials. Created OUTSIDE handler, so it can be reused
const pool = mysql.createPool({
	host: 	process.env.DB_HOST!,
	port: 3306,
	user: 	process.env.DB_USER!,
	password: process.env.DB_PASSWORD!,
	database: process.env.DB_NAME!,
	connectionLimit: 2, // keep small per lambda container
})

export const handler = async (newEvent: any): Promise<any> => {

	// assume fail
	let response:ResponsePayload = { statusCode: 400 }

	const addRegistrationCenter = (centerName:string, streetAddress:string, gpsLongitude:number, gpsLatitude:number, username:string) => {
		return new Promise((resolve, reject) => {

			const insertQuery = "INSERT INTO DonationCenters (name, streetAddress, longitude, latitude, username) VALUES (?,?,?,?,?)"

			pool.query(insertQuery, [centerName, streetAddress, gpsLongitude, gpsLatitude, username], (error, insertResult) => {
				if (error) {
					reject(new Error("Database error: " + error.message))
				} else {
					resolve(insertResult)
				}
			})
		})
	}

	try {
		const event: RequestPayload = typeof newEvent.body === 'string' ? JSON.parse(newEvent.body) : newEvent 
		const centerName = event.centerName
		if (centerName !== undefined) {
			if (centerName === "") { throw new Error("center name field is empty") }
		}

		const streetAddress = event.streetAddress
		if (streetAddress !== undefined) {
			if (streetAddress === "") { throw new Error("street address field is empty") }
		}

		const gpsLongitude = event.gpsLongitude
		if (gpsLongitude !== undefined) {
			if (typeof gpsLongitude !== "number") { throw new Error("gps longitude field is invalid") }
		}

		const gpsLatitude = event.gpsLatitude
		if (gpsLatitude !== undefined) {
			if (typeof gpsLatitude !== 'number') { throw new Error("gps latitude field is invalid") }
		}

		if (gpsLongitude < -180 || gpsLongitude > 180) {
			throw new Error("gps longitude must be between -180 and 180")
		}

		if (gpsLatitude < -90 || gpsLatitude > 90) {
			throw new Error("gps latitude must be between -90 and 90")
		}

		const username = event.username
		if (username !== undefined) {
			if (username === "") { throw new Error("username field is empty") }
		

			const result = await addRegistrationCenter(centerName, streetAddress, gpsLongitude, gpsLatitude, username)

			response.statusCode = 200
			response.centerName = centerName
			response.streetAddress = streetAddress
			response.gpsLongitude = gpsLongitude
			response.gpsLatitude = gpsLatitude
			response.username = username

		} else {
			throw new Error("missing username field")
		}	
	} catch (error) {
		console.error(error)
		response.error = (error as Error).message
	}
	// Since pool is defined OUTSIDE of lambda function, no need to end() or close()
	const ALLOWED_ORIGINS = [
	'https://staging.d1t510xexmmy5y.amplifyapp.com',
	'http://localhost:3000',
	]

	const origin = newEvent.headers?.origin || newEvent.headers?.Origin
	const allowOrigin = origin && ALLOWED_ORIGINS.includes(origin)
		? origin
		: ALLOWED_ORIGINS[0]
	
	return {
		statusCode: response.statusCode,
		headers: { 
			'Access-Control-Allow-Origin': allowOrigin,
			'Access-Control-Allow-Headers': 'Content-Type',
			'Access-Control-Allow-Methods': 'POST,OPTIONS',
			'Vary': 'Origin',
		},
		body: JSON.stringify(response),
	}
}