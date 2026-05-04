const cron = require('node-cron');
const pool = require('../config/db');

// Runs every day at 10:01 PM IST
// Locks tomorrow's meal_day and generates prep reports for all hostels
const startCronJobs = () => {
  cron.schedule('1 22 * * *', async () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const tomorrow = d.toISOString().slice(0, 10);
    
    console.log(`⏰  Cron [10:01 PM]: Locking bookings and generating prep reports for ${tomorrow}...`);

    try {
      // Ensure meal_day exists for tomorrow
      const deadline = new Date();
      deadline.setHours(22, 0, 0, 0);

      await pool.query(
        'INSERT IGNORE INTO meal_days (meal_date, booking_deadline, is_locked) VALUES (?, ?, 1)',
        [tomorrow, deadline]
      );

      // Lock it
      await pool.query('UPDATE meal_days SET is_locked = 1 WHERE meal_date = ?', [tomorrow]);

      const [[md]] = await pool.query('SELECT id FROM meal_days WHERE meal_date = ?', [tomorrow]);
      if (!md) {
        console.log('  ⚠️  No meal_day found, skipping report generation.');
        return;
      }

      // Generate prep reports for each hostel
      const [hostels] = await pool.query('SELECT * FROM hostels');
      for (const h of hostels) {
        const [[ab]] = await pool.query(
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
           ON DUPLICATE KEY UPDATE
             absent_count=VALUES(absent_count),
             guest_count=VALUES(guest_count),
             cook_for=VALUES(cook_for)`,
          [md.id, h.id, h.capacity, ab.cnt, gu.cnt, cook_for]
        );
        console.log(`  📋  ${h.name}: ${h.capacity} residents - ${ab.cnt} absent + ${gu.cnt} guests = Cook for ${cook_for}`);
      }

      console.log(`✅  Prep reports done for ${tomorrow}`);
    } catch (err) {
      console.error('❌  Cron error:', err.message);
    }
  }, { timezone: 'Asia/Kolkata' });

  console.log('🕓  Cron job scheduled: prep reports at 10:01 PM IST daily');
};

module.exports = startCronJobs;