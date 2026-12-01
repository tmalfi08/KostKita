const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Invoice = sequelize.define('Invoice', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  invoice_number: { type: DataTypes.STRING, allowNull: false, unique: true },
  rental_request_id: { type: DataTypes.INTEGER, allowNull: true },
  contract_id: { type: DataTypes.INTEGER, allowNull: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  period_label: { type: DataTypes.STRING, allowNull: false },
  amount: { type: DataTypes.INTEGER, allowNull: false },
  late_fee: { type: DataTypes.INTEGER, defaultValue: 0 },
  due_date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { type: DataTypes.STRING, defaultValue: 'UNPAID', allowNull: false }, // UNPAID, PENDING_VERIFICATION, PAID, EXPIRED, CANCELLED
}, {
  tableName: 'invoices',
  timestamps: true,
});

module.exports = Invoice;
