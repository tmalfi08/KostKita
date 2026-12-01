const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RoomFacility = sequelize.define('RoomFacility', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  room_id: { type: DataTypes.INTEGER, allowNull: false },
  facility_id: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'room_facilities',
  timestamps: true,
});

module.exports = RoomFacility;
