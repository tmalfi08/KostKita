const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RentalContract = sequelize.define('RentalContract', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  contract_number: { type: DataTypes.STRING, allowNull: false, unique: true },
  rental_request_id: { type: DataTypes.INTEGER, allowNull: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  room_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  start_date: { type: DataTypes.DATEONLY, allowNull: false },
  end_date: { type: DataTypes.DATEONLY, allowNull: false },
  duration_months: { type: DataTypes.INTEGER, allowNull: false },
  monthly_price: { type: DataTypes.INTEGER, allowNull: false },
  total_amount: { type: DataTypes.INTEGER, allowNull: false },
  payment_terms: { type: DataTypes.TEXT, allowNull: true },
  rules_snapshot: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.STRING, defaultValue: 'ACTIVE', allowNull: false }, // ACTIVE, EXPIRED, TERMINATED
}, {
  tableName: 'rental_contracts',
  timestamps: true,
});

module.exports = RentalContract;
