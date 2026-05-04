require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const startCron = require('./utils/cronJobs');

// Route imports
const authRoutes    = require('./routes/auth');
const bookingRoutes = require('./routes/bookings');
const managerRoutes = require('./routes/manager');
const adminRoutes   = require('./routes/admin');
const walletRoutes  = require('./routes/wallet');

const app = express();

// Middleware
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000'], credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth',     authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/manager',  managerRoutes);
app.use('/api/admin',    adminRoutes);
app.use('/api/wallet',   walletRoutes);

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

//Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀  OmniMess API running on http://localhost:${PORT}`);
  startCron();
});