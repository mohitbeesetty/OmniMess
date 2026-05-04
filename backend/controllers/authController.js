const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const pool   = require('../config/db');

const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// POST /api/auth/register
exports.register = async (req, res) => {
  const { name, email, password, hostel_id, room_no } = req.body;
  if (!name || !email || !password || !hostel_id)
    return res.status(400).json({ success: false, message: 'All fields required' });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [exist] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exist.length)
      return res.status(409).json({ success: false, message: 'Email already registered' });

    const hash      = await bcrypt.hash(password, 10);
    const qr_token  = uuidv4().replace(/-/g, '');

    const [result] = await conn.query(
      'INSERT INTO users (name, email, password_hash, role, hostel_id, room_no, balance, qr_token) VALUES (?,?,?,?,?,?,?,?)',
      [name, email, hash, 'student', hostel_id, room_no || null, 0, qr_token]
    );

    await conn.commit();
    conn.release();

    const token = signToken(result.insertId, 'student');
    return res.status(201).json({ success: true, token, user: { id: result.insertId, name, email, role: 'student', hostel_id, balance: 0 } });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error(err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password required' });

  const [rows] = await pool.query(
    'SELECT id, name, email, password_hash, role, hostel_id, balance, is_active FROM users WHERE email = ?',
    [email]
  );
  if (!rows.length || !rows[0].is_active)
    return res.status(401).json({ success: false, message: 'Invalid credentials' });

  const user  = rows[0];
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match)
    return res.status(401).json({ success: false, message: 'Invalid credentials' });

  const token = signToken(user.id, user.role);
  delete user.password_hash;
  return res.json({ success: true, token, user });
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  const [rows] = await pool.query(
    'SELECT u.id, u.name, u.email, u.role, u.hostel_id, u.room_no, u.balance, u.qr_token, h.name AS hostel_name FROM users u LEFT JOIN hostels h ON h.id = u.hostel_id WHERE u.id = ?',
    [req.user.id]
  );
  return res.json({ success: true, user: rows[0] });
};

// GET /api/auth/hostels
exports.getHostels = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name FROM hostels ORDER BY name');
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};