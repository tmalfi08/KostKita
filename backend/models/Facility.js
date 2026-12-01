const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Facility = sequelize.define('Facility', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  category: { type: DataTypes.STRING, defaultValue: 'PROPERTY' }, // PROPERTY | ROOM
  icon: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'facilities',
  timestamps: true,
});

module.exports = Facility;
