import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
})

export const handler = async (event) => {
  const [centers] = await pool.query(`
      SELECT donationCenterId,
            name,
            streetAddress
            latitude,
            longitude
      FROM donazion.DonationCenters
      ORDER BY name, donationCenterId
    `)

  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': 'http://localhost:3000'
    },
    body: JSON.stringify({ donationCenters: centers })
  }
}