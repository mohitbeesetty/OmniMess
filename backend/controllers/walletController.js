const pool = require('../config/db');

// GET /api/wallet/balance
exports.getBalance = async (req, res) => {
  const [[row]] = await pool.query('SELECT balance FROM users WHERE id=?', [req.user.id]);
  return res.json({ success: true, balance: row.balance });
};

// GET /api/wallet/transactions
exports.getMyTransactions = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 50',
    [req.user.id]
  );
  return res.json({ success: true, data: rows });
};