const { sequelize } = require('../models');

async function ensureColumns(tableName, columns) {
  const queryInterface = sequelize.getQueryInterface();
  let tableDesc;
  try {
    tableDesc = await queryInterface.describeTable(tableName);
  } catch (err) {
    // Table does not exist yet; sequelize.sync() will create it
    return;
  }

  for (const [colName, colDef] of Object.entries(columns)) {
    if (!tableDesc[colName]) {
      console.log(`[Migration] Adding column ${tableName}.${colName}...`);
      await queryInterface.addColumn(tableName, colName, colDef);
    }
  }
}

async function runSafeMigrations() {
  const { DataTypes } = require('sequelize');

  await ensureColumns('users', {
    email: { type: DataTypes.STRING, allowNull: true },
    full_name: { type: DataTypes.STRING, allowNull: true },
    phone: { type: DataTypes.STRING, allowNull: true },
    role: { type: DataTypes.STRING, defaultValue: 'USER', allowNull: false },
    verification_status: { type: DataTypes.STRING, defaultValue: 'APPROVED', allowNull: false },
    account_status: { type: DataTypes.STRING, defaultValue: 'ACTIVE', allowNull: false },
    business_name: { type: DataTypes.STRING, allowNull: true },
    address: { type: DataTypes.TEXT, allowNull: true },
    identity_number: { type: DataTypes.STRING, allowNull: true },
    avatar_url: { type: DataTypes.STRING, allowNull: true },
    email_verified_at: { type: DataTypes.DATE, allowNull: true },
    last_login_at: { type: DataTypes.DATE, allowNull: true },
    reset_token: { type: DataTypes.STRING, allowNull: true },
    reset_token_expires: { type: DataTypes.DATE, allowNull: true },
  });

  await ensureColumns('kamar', {
    property_id: { type: DataTypes.INTEGER, allowNull: true },
    owner_id: { type: DataTypes.INTEGER, allowNull: true },
    luas_kamar: { type: DataTypes.STRING, allowNull: true },
    harga_tahunan: { type: DataTypes.INTEGER, allowNull: true },
    foto_kamar: { type: DataTypes.STRING, allowNull: true },
    keterangan: { type: DataTypes.TEXT, allowNull: true },
  });

  await ensureColumns('penghuni', {
    property_id: { type: DataTypes.INTEGER, allowNull: true },
    owner_id: { type: DataTypes.INTEGER, allowNull: true },
    user_id: { type: DataTypes.INTEGER, allowNull: true },
  });

  await ensureColumns('pembayaran', {
    property_id: { type: DataTypes.INTEGER, allowNull: true },
    owner_id: { type: DataTypes.INTEGER, allowNull: true },
    user_id: { type: DataTypes.INTEGER, allowNull: true },
  });

  // Sync any newly added tables safely without dropping existing data
  await sequelize.sync({ alter: false });
  console.log('[Migration] Safe database migrations completed.');
}

module.exports = { runSafeMigrations, ensureColumns };
