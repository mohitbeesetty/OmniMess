const pool = require('../config/db');

//GET /api/manager/prep-report  
// Returns the prep report for the manager's hostel for a given date
exports.getPrepReport = async (req, res) => {
  const hostel_id = req.user.hostel_id;
  const date      = req.query.date || new Date().toISOString().slice(0, 10);

  // Check if a stored report exists
  const [stored] = await pool.query(
    `SELECT pr.* FROM prep_reports pr
     JOIN meal_days md ON md.id = pr.meal_day_id
     WHERE md.meal_date = ? AND pr.hostel_id = ?`, [date, hostel_id]
  );
  if (stored.length) return res.json({ success: true, data: stored[0] });

  const [[hostel]]         = await pool.query('SELECT capacity FROM hostels WHERE id = ?', [hostel_id]);
  const [[meal_day]]       = await pool.query('SELECT id FROM meal_days WHERE meal_date = ?', [date]);
  if (!meal_day) return res.json({ success: true, data: { total_residents: hostel.capacity, absent_count: 0, guest_count: 0, cook_for: hostel.capacity, note: 'No bookings recorded yet' } });

  const [[absentRow]]      = await pool.query(
    "SELECT COUNT(*) AS cnt FROM meal_bookings WHERE meal_day_id=? AND home_hostel_id=? AND meal_type='absent'",
    [meal_day.id, hostel_id]
  );
  const [[guestRow]]       = await pool.query(
    "SELECT COUNT(*) AS cnt FROM meal_bookings WHERE meal_day_id=? AND guest_hostel_id=? AND meal_type='guest' AND status='confirmed'",
    [meal_day.id, hostel_id]
  );

  const total_residents = hostel.capacity;
  const absent_count    = absentRow.cnt;
  const guest_count     = guestRow.cnt;
  const cook_for        = total_residents - absent_count + guest_count;

  return res.json({ success: true, data: { total_residents, absent_count, guest_count, cook_for, date } });
};

//GET /api/manager/bookings 
exports.getHostelBookings = async (req, res) => {
  const hostel_id = req.user.hostel_id;
  const date      = req.query.date || new Date().toISOString().slice(0, 10);

  const [rows] = await pool.query(
    `SELECT mb.id, u.name AS student_name, u.room_no, mb.meal_type,
            mb.status, mb.scanned_at, mb.is_fraud, mb.convenience_fee,
            gh.name AS guest_hostel_name
     FROM meal_bookings mb
     JOIN users u       ON u.id  = mb.student_id
     JOIN meal_days md  ON md.id = mb.meal_day_id
     LEFT JOIN hostels gh ON gh.id = mb.guest_hostel_id
     WHERE md.meal_date = ?
       AND (mb.home_hostel_id = ? OR mb.guest_hostel_id = ?)
     ORDER BY u.name`, [date, hostel_id, hostel_id]
  );
  return res.json({ success: true, data: rows });
};

//GET /api/manager/fraud-alerts
exports.getFraudAlerts = async (req, res) => {
  const hostel_id = req.user.hostel_id;
  const [rows] = await pool.query(
    `SELECT mb.id AS booking_id, u.name AS student_name, u.room_no,
            md.meal_date, mb.fraud_reason, mb.scanned_at,
            f.amount AS fine_amount, f.paid
     FROM meal_bookings mb
     JOIN users u      ON u.id  = mb.student_id
     JOIN meal_days md ON md.id = mb.meal_day_id
     LEFT JOIN fines f ON f.booking_id = mb.id
     WHERE mb.is_fraud = 1 AND mb.scan_hostel_id = ?
     ORDER BY md.meal_date DESC`, [hostel_id]
  );
  return res.json({ success: true, data: rows });
};

//GET /api/manager/financials
exports.getHostelFinancials = async (req, res) => {
  const hostel_id = req.user.hostel_id;
  const [[fin]] = await pool.query(
    'SELECT * FROM hostel_financials WHERE hostel_id = ?', [hostel_id]
  );
  return res.json({ success: true, data: fin });
};