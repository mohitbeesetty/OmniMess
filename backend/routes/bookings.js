const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  getCrowdMeter, createBooking, getMyBookings, getBookingById, scanQR
} = require('../controllers/bookingController');

router.get('/crowd-meter',          protect, getCrowdMeter);
router.post('/',                    protect, restrictTo('student'), createBooking);
router.get('/my',                   protect, restrictTo('student'), getMyBookings);
router.get('/:id',                  protect, getBookingById);
router.post('/scan',                protect, restrictTo('manager','admin'), scanQR);

module.exports = router;