const pool = require('../config/db');

const MEAL_PRICE      = 150;
const ADMIN_CHARGE    = 54;
const VARIABLE_COST   = 96;
const CONVENIENCE_FEE = 50;
const FINE_AMOUNT     = parseFloat(process.env.FINE_AMOUNT) || 150;

// get or create meal_day row
async function getOrCreateMealDay(conn, date) {
  const [rows] = await conn.query('SELECT * FROM meal_days WHERE meal_date = ?', [date]);
  if (rows.length) return rows[0];
  
  const deadlineDate = new Date(date);
  deadlineDate.setDate(deadlineDate.getDate() - 1);
  deadlineDate.setHours(22, 0, 0, 0);

  const [result] = await conn.query(
    'INSERT INTO meal_days (meal_date, booking_deadline, is_locked) VALUES (?, ?, 0)',
    [date, deadlineDate]
  );
  return { id: result.insertId, meal_date: date, booking_deadline: deadlineDate, is_locked: 0 };
}

// check guest slot
async function guestSlotAvailable(conn, meal_day_id, guest_hostel_id) {
  const [[hostel]]  = await conn.query('SELECT guest_limit FROM hostels WHERE id = ?', [guest_hostel_id]);
  const [[{ cnt }]] = await conn.query(
    "SELECT COUNT(*) AS cnt FROM meal_bookings WHERE meal_day_id=? AND guest_hostel_id=? AND status IN ('pending','confirmed')",
    [meal_day_id, guest_hostel_id]
  );
  return parseInt(cnt) < hostel.guest_limit;
}

// GET /api/bookings/crowd-meter
exports.getCrowdMeter = async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const [hostels] = await pool.query(`
      SELECT h.id, h.name, h.capacity, h.guest_limit,
             COUNT(mb.id) AS booked_guests
      FROM hostels h
      LEFT JOIN meal_bookings mb
        ON mb.guest_hostel_id = h.id
        AND mb.meal_day_id = (SELECT id FROM meal_days WHERE meal_date = ?)
        AND mb.status IN ('pending','confirmed')
      GROUP BY h.id`, [date]);

    return res.json({
      success: true,
      data: hostels.map(h => ({
        ...h,
        booked_guests: parseInt(h.booked_guests) || 0,
        slots_left:    Math.max(0, h.guest_limit - (parseInt(h.booked_guests) || 0)),
        is_full:       (parseInt(h.booked_guests) || 0) >= h.guest_limit,
      }))
    });
  } catch (err) {
    console.error('getCrowdMeter error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/bookings
exports.createBooking = async (req, res) => {
  const { meal_type, guest_hostel_id, date } = req.body;
  const student_id     = req.user.id;
  const home_hostel_id = req.user.hostel_id;

  // Basic validation
  if (!['home', 'guest', 'absent'].includes(meal_type))
    return res.status(400).json({ success: false, message: 'Invalid meal type selected.' });

  if (!home_hostel_id)
    return res.status(400).json({ success: false, message: 'Your account has no home hostel. Contact admin.' });

  if (meal_type === 'guest' && !guest_hostel_id)
    return res.status(400).json({ success: false, message: 'Please select a guest hostel.' });

  if (meal_type === 'guest' && String(guest_hostel_id) === String(home_hostel_id))
    return res.status(400).json({ success: false, message: 'Guest hostel must be different from your home hostel.' });

  const mealDate = date;
  if (!mealDate)
    return res.status(400).json({ success: false, message: 'Meal date is required.' });

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const mealDay  = await getOrCreateMealDay(conn, mealDate);
    const now      = new Date();
    const deadline = new Date(mealDay.booking_deadline);

    // Lock check
    if (mealDay.is_locked) {
      await conn.rollback(); conn.release();
      return res.status(400).json({
        success:  false,
        deadline: true,
        message:  `⏰ Bookings are locked for ${mealDate}. The 10:00 PM deadline has passed.`
      });
    }
    if (now > deadline) {
      await conn.rollback(); conn.release();
      return res.status(400).json({
        success:  false,
        deadline: true,
        message:  `⏰ Booking deadline has passed! Bookings for ${mealDate} closed at 10:00 PM. The mess will cook the default meal for all residents.`
      });
    }

    // Duplicate booking check
    const [existing] = await conn.query(
      'SELECT id FROM meal_bookings WHERE meal_day_id = ? AND student_id = ?',
      [mealDay.id, student_id]
    );
    if (existing.length) {
      await conn.rollback(); conn.release();
      return res.status(409).json({ success: false, message: `You already have a booking for ${mealDate}.` });
    }

    // Guest slot availability
    if (meal_type === 'guest') {
      const available = await guestSlotAvailable(conn, mealDay.id, guest_hostel_id);
      if (!available) {
        await conn.rollback(); conn.release();
        return res.status(400).json({ success: false, message: 'This hostel is fully booked for guests. Please choose another hostel.' });
      }
    }

    // Calculate charges
    let charge = MEAL_PRICE, refund = 0, fee = 0;
    if (meal_type === 'absent') { charge = ADMIN_CHARGE; refund = VARIABLE_COST; }
    if (meal_type === 'guest')  { charge = MEAL_PRICE + CONVENIENCE_FEE; fee = CONVENIENCE_FEE; }

    // Wallet balance check
    const [[student]] = await conn.query('SELECT balance FROM users WHERE id = ?', [student_id]);
    const balance     = parseFloat(student.balance);
    if (balance < charge) {
      await conn.rollback(); conn.release();
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. You need ₹${charge} but have ₹${balance.toFixed(2)}. Please ask admin to top up your wallet.`
      });
    }

    // Insert booking
    const [ins] = await conn.query(
      `INSERT INTO meal_bookings
         (meal_day_id, student_id, home_hostel_id, meal_type, guest_hostel_id,
          status, base_charge, admin_charge, variable_cost, convenience_fee, refund_amount)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        mealDay.id, student_id, home_hostel_id, meal_type,
        meal_type === 'guest' ? guest_hostel_id : null,
        'confirmed', MEAL_PRICE, ADMIN_CHARGE, VARIABLE_COST, fee, refund
      ]
    );
    const booking_id = ins.insertId;

    // Debit wallet
    await conn.query('UPDATE users SET balance = balance - ? WHERE id = ?', [charge, student_id]);
    await conn.query(
      'INSERT INTO transactions (user_id, booking_id, type, amount, description) VALUES (?,?,?,?,?)',
      [student_id, booking_id, 'charge', charge, `Meal booking - ${meal_type} - ${mealDate}`]
    );

    // Refund variable cost if absent
    if (meal_type === 'absent') {
      await conn.query('UPDATE users SET balance = balance + ? WHERE id = ?', [refund, student_id]);
      await conn.query(
        'INSERT INTO transactions (user_id, booking_id, type, amount, description) VALUES (?,?,?,?,?)',
        [student_id, booking_id, 'refund', refund, `Food cost rebate for absence on ${mealDate}`]
      );
    }

    // Inter-hostel transfer for guest booking
    if (meal_type === 'guest') {
      const transfer = MEAL_PRICE;
      await conn.query(
        'UPDATE hostel_financials SET balance = balance - ?, total_payout = total_payout + ? WHERE hostel_id = ?',
        [transfer, transfer, home_hostel_id]
      );
      await conn.query(
        'UPDATE hostel_financials SET balance = balance + ?, total_revenue = total_revenue + ? WHERE hostel_id = ?',
        [transfer + fee, transfer + fee, guest_hostel_id]
      );
      await conn.query(
        'INSERT INTO hostel_transfers (booking_id, from_hostel_id, to_hostel_id, amount) VALUES (?,?,?,?)',
        [booking_id, home_hostel_id, guest_hostel_id, transfer]
      );
    }

    await conn.commit();
    conn.release();

    const chargeMsg = meal_type === 'absent'
      ? `₹${ADMIN_CHARGE} charged, ₹${VARIABLE_COST} rebate added to your wallet`
      : meal_type === 'guest'
      ? `₹${charge} charged (₹150 base + ₹50 convenience fee)`
      : `₹${charge} charged from your wallet`;

    return res.status(201).json({
      success:    true,
      message:    `Booking confirmed for ${mealDate}! ${chargeMsg}.`,
      booking_id: booking_id
    });

  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('createBooking error:', err);
    return res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  }
};

// GET /api/bookings/my
exports.getMyBookings = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT mb.*, md.meal_date,
              hh.name AS home_hostel_name,
              gh.name AS guest_hostel_name
       FROM meal_bookings mb
       JOIN meal_days md ON md.id = mb.meal_day_id
       JOIN hostels hh   ON hh.id = mb.home_hostel_id
       LEFT JOIN hostels gh ON gh.id = mb.guest_hostel_id
       WHERE mb.student_id = ?
       ORDER BY md.meal_date DESC
       LIMIT 30`,
      [req.user.id]
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getMyBookings error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/bookings/:id
exports.getBookingById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT mb.*, md.meal_date, u.name AS student_name, u.qr_token,
              hh.name AS home_hostel_name, gh.name AS guest_hostel_name
       FROM meal_bookings mb
       JOIN meal_days md ON md.id = mb.meal_day_id
       JOIN users u       ON u.id  = mb.student_id
       JOIN hostels hh    ON hh.id = mb.home_hostel_id
       LEFT JOIN hostels gh ON gh.id = mb.guest_hostel_id
       WHERE mb.id = ?`,
      [req.params.id]
    );
    if (!rows.length)
      return res.status(404).json({ success: false, message: 'Booking not found' });
    if (req.user.role === 'student' && rows[0].student_id !== req.user.id)
      return res.status(403).json({ success: false, message: 'Access denied' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/bookings/scan
exports.scanQR = async (req, res) => {
  const { qr_token, scan_hostel_id } = req.body;
  if (!qr_token || !scan_hostel_id)
    return res.status(400).json({ success: false, message: 'qr_token and scan_hostel_id required' });

  const today = new Date().toISOString().slice(0, 10);
  const conn  = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[student]] = await conn.query(
      'SELECT id, hostel_id FROM users WHERE qr_token = ? AND is_active = 1', [qr_token]
    );
    if (!student) {
      conn.release();
      return res.json({ success: true, allowed: false, color: 'red', message: 'Unknown QR code. Entry denied.' });
    }

    const [[booking]] = await conn.query(
      `SELECT mb.* FROM meal_bookings mb
       JOIN meal_days md ON md.id = mb.meal_day_id
       WHERE md.meal_date = ? AND mb.student_id = ?`,
      [today, student.id]
    );

    // No booking → default home hostel
    if (!booking) {
      if (String(student.hostel_id) !== String(scan_hostel_id)) {
        await conn.rollback(); conn.release();
        return res.json({ success: true, allowed: false, color: 'red', message: 'No booking found and this is not your home hostel. Entry denied.' });
      }
      await conn.commit(); conn.release();
      return res.json({ success: true, allowed: true, color: 'green', message: '✅ Default home meal. Entry allowed.' });
    }

    // Already scanned
    if (booking.scanned_at) {
      await conn.rollback(); conn.release();
      return res.json({ success: true, allowed: false, color: 'orange', message: '⚠️ QR already scanned today. Entry denied.' });
    }

    // Fraud: claimed absent but shows up
    if (booking.meal_type === 'absent') {
      await conn.query(
        `UPDATE meal_bookings SET is_fraud=1, fraud_reason=?, scanned_at=NOW(), scan_hostel_id=?, status='flagged' WHERE id=?`,
        ['Claimed absent rebate but attempted gate entry', scan_hostel_id, booking.id]
      );
      await conn.query('UPDATE users SET balance = balance - ? WHERE id = ?', [VARIABLE_COST, student.id]);
      await conn.query(
        'INSERT INTO fines (student_id, booking_id, amount, reason) VALUES (?,?,?,?)',
        [student.id, booking.id, FINE_AMOUNT, 'Fraud: claimed rebate but attempted to eat']
      );
      await conn.query('UPDATE users SET balance = balance - ? WHERE id = ?', [FINE_AMOUNT, student.id]);
      await conn.commit(); conn.release();
      return res.json({ success: true, allowed: false, color: 'red', message: '🚨 FRAUD DETECTED! Rebate reversed and fine of ₹150 issued. Entry denied.' });
    }

    // Guest at wrong hostel
    if (booking.meal_type === 'guest' && String(booking.guest_hostel_id) !== String(scan_hostel_id)) {
      await conn.rollback(); conn.release();
      return res.json({ success: true, allowed: false, color: 'red', message: 'Wrong hostel! Your guest booking is at a different hostel. Entry denied.' });
    }

    // Home student at wrong hostel
    if (booking.meal_type === 'home' && String(booking.home_hostel_id) !== String(scan_hostel_id)) {
      await conn.rollback(); conn.release();
      return res.json({ success: true, allowed: false, color: 'red', message: 'This is not your home hostel. Entry denied.' });
    }

    // All good
    await conn.query(
      'UPDATE meal_bookings SET scanned_at = NOW(), scan_hostel_id = ? WHERE id = ?',
      [scan_hostel_id, booking.id]
    );
    await conn.commit(); conn.release();
    return res.json({ success: true, allowed: true, color: 'green', message: '✅ Entry allowed. Enjoy your meal!' });

  } catch (err) {
    await conn.rollback(); conn.release();
    console.error('scanQR error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};