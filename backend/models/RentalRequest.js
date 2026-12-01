const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RentalRequest = sequelize.define('RentalRequest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  room_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  check_in_date: { type: DataTypes.DATEONLY, allowNull: false },
  duration_months: { type: DataTypes.INTEGER, defaultValue: 1, allowNull: false },
  monthly_price: { type: DataTypes.INTEGER, allowNull: false },
  total_amount: { type: DataTypes.INTEGER, allowNull: false },
  identity_number: { type: DataTypes.STRING, allowNull: true },
  notes: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.STRING, defaultValue: 'PENDING', allowNull: false }, // PENDING, APPROVED, REJECTED, CANCELLED, EXPIRED
  rejection_reason: { type: DataTypes.TEXT, allowNull: true },
  approved_at: { type: DataTypes.DATE, allowNull: true },
  expires_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'rental_requests',
  timestamps: true,
});

module.exports = RentalRequest;
