const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const dialect = process.env.DB_DIALECT || 'sqlite';
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = parseInt(process.env.DB_PORT || '5432', 10);
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD || 'postgres';
const dbName = process.env.DB_NAME || 'kostkita';
const dbStorage = process.env.DB_STORAGE
  ? path.resolve(__dirname, '..', process.env.DB_STORAGE)
  : path.join(__dirname, '..', 'database.sqlite');

let sequelize;

if (process.env.DATABASE_URL) {
  console.log('[Database] 🐘 Menggunakan PostgreSQL via DATABASE_URL');
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    dialectOptions:
      process.env.DB_SSL === 'true'
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : {},
  });
} else if (dialect === 'postgres') {
  console.log(`[Database] 🐘 Menggunakan PostgreSQL Database (${dbHost}:${dbPort}/${dbName})`);
  sequelize = new Sequelize(dbName, dbUser, dbPassword, {
    host: dbHost,
    port: dbPort,
    dialect: 'postgres',
    logging: false,
  });
} else {
  console.log(`[Database] 💡 Menggunakan SQLite Database ('${path.basename(dbStorage)}')`);
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: dbStorage,
    logging: false,
  });
}

module.exports = { sequelize };
