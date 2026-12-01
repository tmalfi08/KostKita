const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Kamar = sequelize.define('Kamar', {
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
  nomor_kamar: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  lantai: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  luas_kamar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  harga_bulanan: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  harga_tahunan: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  foto_kamar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  keterangan: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'Tersedia',
    allowNull: false,
  },
}, {
  tableName: 'kamar',
  timestamps: true,
});

module.exports = Kamar;
