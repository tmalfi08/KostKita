const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PaymentProof = sequelize.define('PaymentProof', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  payment_transaction_id: { type: DataTypes.INTEGER, allowNull: false },
  file_path: { type: DataTypes.STRING, allowNull: false },
  original_name: { type: DataTypes.STRING, allowNull: false },
  mime_type: { type: DataTypes.STRING, allowNull: true },
  file_size: { type: DataTypes.INTEGER, allowNull: true },
}, {
  tableName: 'payment_proofs',
  timestamps: true,
});

module.exports = PaymentProof;
