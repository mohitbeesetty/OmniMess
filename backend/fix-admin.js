require('dotenv').config();
const bcrypt = require('bcrypt');
const mysql  = require('mysql2/promise');

async function main() {
  console.log('🔧  Connecting to database...');
  let db;
  try {
    db = await mysql.createConnection({
      host:     process.env.DB_HOST     || 'localhost',
      user:     process.env.DB_USER     || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME     || 'omnimess',
    });
  } catch (err) {
    console.error('❌  Cannot connect to MySQL:', err.message);
    console.error('    Check your DB_PASSWORD in backend/.env');
    process.exit(1);
  }

  console.log('✅  Connected!');

  // Generate a real hash for Admin@123
  const password   = 'Admin@123';
  const hash       = await bcrypt.hash(password, 10);
  const qr_token   = 'adminqrtoken000000000000000000001';

  // Delete old broken admin if exists
  await db.query("DELETE FROM users WHERE email = 'admin@omnimess.com'");

  // Insert fresh admin with correct hash
  await db.query(
    `INSERT INTO users (name, email, password_hash, role, hostel_id, qr_token, balance, is_active)
     VALUES (?, ?, ?, 'admin', NULL, ?, 0, 1)`,
    ['Super Admin', 'admin@omnimess.com', hash, qr_token]
  );

  console.log('');
  console.log('✅  Admin user created successfully!');
  console.log('');
  console.log('   Email    : admin@omnimess.com');
  console.log('   Password : Admin@123');
  console.log('');
  console.log('👉  Now go to http://localhost:3000/login and sign in.');
  console.log('');

  await db.end();
}

main().catch(err => {
  console.error('❌  Unexpected error:', err.message);
  process.exit(1);
});