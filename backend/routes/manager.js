const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const { getPrepReport, getHostelBookings, getFraudAlerts, getHostelFinancials } = require('../controllers/managerController');

router.use(protect, restrictTo('manager', 'admin'));
router.get('/prep-report',  getPrepReport);
router.get('/bookings',     getHostelBookings);
router.get('/fraud-alerts', getFraudAlerts);
router.get('/financials',   getHostelFinancials);

module.exports = router;