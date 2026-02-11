const pool = require('../config/db');

exports.createUser = async (phone, hashedPassword, role) => {
  const result = await pool.query(
    `INSERT INTO users (phone, password, role)
     VALUES ($1, $2, $3)
     RETURNING user_id, phone, role`,
    [phone, hashedPassword, role]
  );
  return result.rows[0];
};

exports.findByPhone = async (phone) => {
  const result = await pool.query(
    `SELECT * FROM users WHERE phone = $1`,
    [phone]
  );
  return result.rows[0];
};
