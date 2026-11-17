import mysql from 'mysql2/promise'


const pool = mysql.createPool(
{
    host: process.env.DB_HOST,
    port: 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
})

export async function handler() {
    //sql query

    const [centers] = await pool.query(`
        SELECT id,
            name AS centerName,
            item_count AS itemCount,
            inventory_value AS inventoryValue
        FROM list_centers_demo
        ORDER BY name, id
    `)
    
    // Put your return block here
    return {
        statusCode: 200,
        body: JSON.stringify({ donationCenters: centers }),
    }
}