import mysql from 'mysql2/promise'

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
})

export const handler = async (event) => {
    
    const [dashboard] = await pool.query(`
        SELECT
            (SELECT COUNT(*) FROM donazion.DonationCenters) AS donationCenters,
            (SELECT COUNT(*) FROM donazion.Categories) AS categories,
            (SELECT COUNT(*) FROM donazion.CategoryItems) AS categoryItems
    `)

  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': 'https://staging.d1t510xexmmy5y.amplifyapp.com'
    },
    body: JSON.stringify(dashboard[0])
  }
}