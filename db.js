const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,       
  user: process.env.DB_USER,       // This will be 'root'
  password: process.env.DB_PASSWORD, 
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function initDb() {
  try {
    const connection = await pool.getConnection();
    console.log('[Feature-API] Connected to MySQL database.');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS shop_features (
        id INT AUTO_INCREMENT PRIMARY KEY,
        shop_id INT NOT NULL UNIQUE,
        features JSON NOT NULL
      )
    `);

    // Insert Shop 101 (Banner ON)
    const featuresShop1 = {
      "show-promo-banner": true,
      "enable-new-checkout": false
    };

    await connection.query(
      `INSERT IGNORE INTO shop_features (shop_id, features) VALUES (?, ?)`,
      ['101', JSON.stringify(featuresShop1)]
    );

    // Insert Shop 102 (Banner OFF)
    const featuresShop2 = {
      "show-promo-banner": false,
      "enable-new-checkout": false
    };

    await connection.query(
      `INSERT IGNORE INTO shop_features (shop_id, features) VALUES (?, ?)`,
      ['102', JSON.stringify(featuresShop2)]
    );

    console.log('Shop features table initialized.');
    connection.release();
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }
}

module.exports = { pool, initDb };