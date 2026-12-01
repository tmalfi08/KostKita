const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Pembayaran = sequelize.define('Pembayaran', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  property_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  owner_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  penghuni_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'penghuni',
      key: 'id',
    },
  },
  bulan: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  tanggal_bayar: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  jumlah: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'Belum Lunas',
    allowNull: false,
  },
}, {
  tableName: 'pembayaran',
  timestamps: true,
});

module.exports = Pembayaran;
