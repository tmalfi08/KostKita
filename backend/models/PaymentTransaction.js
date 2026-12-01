const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PaymentTransaction = sequelize.define('PaymentTransaction', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  invoice_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  payment_method: { type: DataTypes.STRING, allowNull: false }, // MANUAL_TRANSFER, GATEWAY_QRIS, GATEWAY_VA
  payment_reference: { type: DataTypes.STRING, allowNull: false, unique: true },
  amount: { type: DataTypes.INTEGER, allowNull: false },
  payment_status: { type: DataTypes.STRING, defaultValue: 'PENDING', allowNull: false }, // PENDING, PENDING_VERIFICATION, PAID, REJECTED, FAILED, EXPIRED, REFUNDED
  paid_at: { type: DataTypes.DATE, allowNull: true },
  verified_by: { type: DataTypes.INTEGER, allowNull: true },
  rejection_reason: { type: DataTypes.TEXT, allowNull: true },
  gateway_reference: { type: DataTypes.STRING, allowNull: true },
  idempotency_key: { type: DataTypes.STRING, allowNull: true, unique: true },
}, {
  tableName: 'payment_transactions',
  timestamps: true,
});

module.exports = PaymentTransaction;
