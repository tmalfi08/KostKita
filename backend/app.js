const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const kamarRoutes = require('./routes/kamarRoutes');
const penghuniRoutes = require('./routes/penghuniRoutes');
const pembayaranRoutes = require('./routes/pembayaranRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const verificationRoutes = require('./routes/verificationRoutes');
const superAdminRoutes = require('./routes/superAdminRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const marketplaceRoutes = require('./routes/marketplaceRoutes');
const rentalRoutes = require('./routes/rentalRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const supportRoutes = require('./routes/supportRoutes');

const app = express();

// Middleware
const rawOrigin = process.env.CORS_ORIGIN || '*';
const allowedOrigin = rawOrigin.includes(',')
  ? rawOrigin.split(',').map((o) => o.trim())
  : rawOrigin;
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Static public uploads ONLY (private documents in storage/private are never exposed here)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/kamar', kamarRoutes);
app.use('/api/penghuni', penghuniRoutes);
app.use('/api/pembayaran', pembayaranRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/verifications', verificationRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/marketplace', marketplaceRoutes);
app.use('/api/rentals', rentalRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/support', supportRoutes);

app.get('/', (req, res) => {
  res.json({
    message: 'KostKita REST API is running!',
    status: 'Active',
    version: '2.0.0',
  });
});

// Global error handler (including Multer file upload errors)
app.use((err, req, res, next) => {
  if (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran file maksimal 5MB!' });
    }
    return res.status(err.status || 400).json({ message: err.message || 'Terjadi kesalahan permintaan.' });
  }
  next();
});

module.exports = app;
