const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const { getBalance, getMyTransactions } = require('../controllers/walletController');
const { getMyQR } = require('../controllers/qrController');

router.get('/balance',      protect, getBalance);
router.get('/transactions', protect, getMyTransactions);
router.get('/qr',           protect, getMyQR);

module.exports = router;