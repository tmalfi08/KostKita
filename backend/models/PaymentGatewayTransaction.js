const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PaymentGatewayTransaction = sequelize.define('PaymentGatewayTransaction', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  payment_transaction_id: { type: DataTypes.INTEGER, allowNull: false },
  provider: { type: DataTypes.STRING, defaultValue: 'MIDTRANS_SANDBOX' },
  order_id: { type: DataTypes.STRING, allowNull: false, unique: true },
  gross_amount: { type: DataTypes.INTEGER, allowNull: false },
  payment_type: { type: DataTypes.STRING, allowNull: true },
  transaction_status: { type: DataTypes.STRING, defaultValue: 'pending' },
  va_number: { type: DataTypes.STRING, allowNull: true },
  qris_url: { type: DataTypes.STRING, allowNull: true },
  signature_key: { type: DataTypes.STRING, allowNull: true },
  raw_payload: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'payment_gateway_transactions',
  timestamps: true,
});

module.exports = PaymentGatewayTransaction;
