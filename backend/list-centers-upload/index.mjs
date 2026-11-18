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
    SELECT id,
           name AS centerName,
           item_count AS itemCount,
           inventory_value AS inventoryValue
    FROM list_centers_demo
    ORDER BY name, id
  `)

  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': 'http://localhost:3000'
    },
    body: JSON.stringify({ donationCenters: centers })
  }
}