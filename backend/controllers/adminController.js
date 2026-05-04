const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const pool   = require('../config/db');

// GET /api/admin/dashboard
exports.getDashboard = async (req, res) => {
  const [[students]]     = await pool.query("SELECT COUNT(*) AS cnt FROM users WHERE role='student'");
  const [[bookingsToday]]= await pool.query(
    "SELECT COUNT(*) AS cnt FROM meal_bookings mb JOIN meal_days md ON md.id=mb.meal_day_id WHERE md.meal_date=CURDATE()"
  );
  const [[fraudTotal]]   = await pool.query("SELECT COUNT(*) AS cnt FROM meal_bookings WHERE is_fraud=1");
  const [hostels]        = await pool.query(
    `SELECT h.id, h.name, h.capacity, h.guest_limit,
            COALESCE(hf.balance, 0) AS balance,
            COALESCE(hf.total_revenue, 0) AS total_revenue
     FROM hostels h LEFT JOIN hostel_financials hf ON hf.hostel_id = h.id`
  );
  return res.json({ success: true, data: { students: students.cnt, bookings_today: bookingsToday.cnt, frauds: fraudTotal.cnt, hostels } });
};

// POST /api/admin/users  (create manager/student)
exports.createUser = async (req, res) => {
  const { name, email, password, role, hostel_id, room_no } = req.body;
  if (!name || !email || !password || !role)
    return res.status(400).json({ success: false, message: 'name, email, password, role required' });
  if (!['student','manager','admin'].includes(role))
    return res.status(400).json({ success: false, message: 'Invalid role' });

  const hash      = await bcrypt.hash(password, 10);
  const qr_token  = uuidv4().replace(/-/g, '');
  try {
    const [res2] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, hostel_id, room_no, qr_token) VALUES (?,?,?,?,?,?,?)',
      [name, email, hash, role, hostel_id || null, room_no || null, qr_token]
    );
    return res.status(201).json({ success: true, user_id: res2.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ success: false, message: 'Email already exists' });
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/admin/users
exports.getUsers = async (req, res) => {
  const { role, hostel_id } = req.query;
  let sql    = 'SELECT u.id, u.name, u.email, u.role, u.hostel_id, u.room_no, u.balance, u.is_active, h.name AS hostel_name FROM users u LEFT JOIN hostels h ON h.id=u.hostel_id WHERE 1=1';
  const args = [];
  if (role)      { sql += ' AND u.role=?';      args.push(role); }
  if (hostel_id) { sql += ' AND u.hostel_id=?'; args.push(hostel_id); }
  sql += ' ORDER BY u.name';
  const [rows] = await pool.query(sql, args);
  return res.json({ success: true, data: rows });
};

// PATCH /api/admin/users/:id/topup
exports.topUpBalance = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0)
    return res.status(400).json({ success: false, message: 'Valid amount required' });

  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    await conn.query('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, req.params.id]);
    await conn.query(
      "INSERT INTO transactions (user_id, type, amount, description) VALUES (?,?,?,?)",
      [req.params.id, 'topup', amount, 'Admin top-up']
    );
    await conn.commit(); conn.release();
    return res.json({ success: true, message: `₹${amount} added successfully` });
  } catch (err) {
    await conn.rollback(); conn.release();
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/admin/hostels
exports.getHostels = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT h.*, COALESCE(hf.balance,0) AS balance, COALESCE(hf.total_revenue,0) AS total_revenue,
            COALESCE(hf.total_payout,0) AS total_payout
     FROM hostels h LEFT JOIN hostel_financials hf ON hf.hostel_id=h.id`
  );
  return res.json({ success: true, data: rows });
};

// POST /api/admin/hostels
exports.createHostel = async (req, res) => {
  const { name, capacity } = req.body;
  if (!name || !capacity)
    return res.status(400).json({ success: false, message: 'name and capacity required' });

  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    const [r] = await conn.query('INSERT INTO hostels (name, capacity) VALUES (?,?)', [name, capacity]);
    await conn.query('INSERT INTO hostel_financials (hostel_id) VALUES (?)', [r.insertId]);
    await conn.commit(); conn.release();
    return res.status(201).json({ success: true, hostel_id: r.insertId });
  } catch (err) {
    await conn.rollback(); conn.release();
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/admin/transactions
exports.getTransactions = async (req, res) => {
  const { user_id, type, from, to } = req.query;
  let sql  = `SELECT t.*, u.name AS user_name FROM transactions t JOIN users u ON u.id=t.user_id WHERE 1=1`;
  const args = [];
  if (user_id) { sql += ' AND t.user_id=?'; args.push(user_id); }
  if (type)    { sql += ' AND t.type=?';    args.push(type); }
  if (from)    { sql += ' AND DATE(t.created_at)>=?'; args.push(from); }
  if (to)      { sql += ' AND DATE(t.created_at)<=?'; args.push(to); }
  sql += ' ORDER BY t.created_at DESC LIMIT 200';
  const [rows] = await pool.query(sql, args);
  return res.json({ success: true, data: rows });
};

// POST /api/admin/generate-prep-reports
exports.generatePrepReports = async (req, res) => {
  const date  = req.body.date || new Date().toISOString().slice(0, 10);
  const [[md]] = await pool.query('SELECT id FROM meal_days WHERE meal_date=?', [date]);
  if (!md) return res.status(404).json({ success: false, message: 'No meal_day for this date' });

  const [hostels] = await pool.query('SELECT * FROM hostels');
  const reports   = [];

  for (const h of hostels) {
    const [[ab]]  = await pool.query(
      "SELECT COUNT(*) AS cnt FROM meal_bookings WHERE meal_day_id=? AND home_hostel_id=? AND meal_type='absent'",
      [md.id, h.id]
    );
    const [[gu]] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM meal_bookings WHERE meal_day_id=? AND guest_hostel_id=? AND meal_type='guest' AND status='confirmed'",
      [md.id, h.id]
    );
    const cook_for = h.capacity - ab.cnt + gu.cnt;
    await pool.query(
      `INSERT INTO prep_reports (meal_day_id, hostel_id, total_residents, absent_count, guest_count, cook_for)
       VALUES (?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE absent_count=VALUES(absent_count), guest_count=VALUES(guest_count), cook_for=VALUES(cook_for)`,
      [md.id, h.id, h.capacity, ab.cnt, gu.cnt, cook_for]
    );
    reports.push({ hostel: h.name, cook_for });
  }

  // Lock the meal day
  await pool.query('UPDATE meal_days SET is_locked=1 WHERE id=?', [md.id]);
  return res.json({ success: true, message: 'Prep reports generated', data: reports });
};