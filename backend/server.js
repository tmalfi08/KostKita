const app = require('./app');
const { sequelize } = require('./models');
const { runSafeMigrations } = require('./utils/migrate');
const seedData = require('./seeders/seed');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // 1. Connect to database
    await sequelize.authenticate();
    console.log('[Sequelize] Koneksi ke Database berhasil terhubung.');

    // 2. Run safe migrations & sync new tables
    await runSafeMigrations();

    // 3. Seed default data if empty / backfill
    await seedData();

    // 4. Start HTTP Server
    const server = app.listen(PORT, () => {
      console.log(`===========================================`);
      console.log(`🚀 Server KostKita Backend Berjalan!`);
      console.log(`🌐 Server URL: http://localhost:${PORT}`);
      console.log(`===========================================`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} sudah digunakan oleh proses lain. Harap matikan proses pada port ${PORT}.`);
        process.exit(1);
      } else {
        console.error('❌ Server error:', err);
      }
    });
  } catch (error) {
    console.error('❌ Terjadi kesalahan saat menyalakan server backend:', error.message);
  }
}

startServer();
