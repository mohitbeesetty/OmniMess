const QRCode = require('qrcode');
const pool   = require('../config/db');

// GET /api/qr/my-qr
exports.getMyQR = async (req, res) => {
  const [[user]] = await pool.query('SELECT qr_token, name FROM users WHERE id=?', [req.user.id]);
  if (!user || !user.qr_token)
    return res.status(404).json({ success: false, message: 'No QR token found' });

  try {
    const qrDataURL = await QRCode.toDataURL(user.qr_token, { width: 300, margin: 2 });
    return res.json({ success: true, qr: qrDataURL, token: user.qr_token, name: user.name });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'QR generation failed' });
  }
};