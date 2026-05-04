const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const {
  getDashboard, createUser, getUsers, topUpBalance,
  getHostels, createHostel, getTransactions, generatePrepReports
} = require('../controllers/adminController');

router.use(protect, restrictTo('admin'));
router.get('/dashboard',             getDashboard);
router.post('/users',                createUser);
router.get('/users',                 getUsers);
router.patch('/users/:id/topup',     topUpBalance);
router.get('/hostels',               getHostels);
router.post('/hostels',              createHostel);
router.get('/transactions',          getTransactions);
router.post('/generate-prep-reports',generatePrepReports);

module.exports = router;