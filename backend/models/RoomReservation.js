const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RoomReservation = sequelize.define('RoomReservation', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  rental_request_id: { type: DataTypes.INTEGER, allowNull: false },
  room_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  start_date: { type: DataTypes.DATEONLY, allowNull: false },
  end_date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { type: DataTypes.STRING, defaultValue: 'ACTIVE', allowNull: false }, // ACTIVE, CONFIRMED, EXPIRED, CANCELLED
  expires_at: { type: DataTypes.DATE, allowNull: false },
}, {
  tableName: 'room_reservations',
  timestamps: true,
});

module.exports = RoomReservation;
