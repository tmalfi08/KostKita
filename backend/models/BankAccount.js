const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BankAccount = sequelize.define('BankAccount', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  bank_name: { type: DataTypes.STRING, allowNull: false },
  account_number: { type: DataTypes.STRING, allowNull: false },
  account_holder: { type: DataTypes.STRING, allowNull: false },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'bank_accounts',
  timestamps: true,
});

module.exports = BankAccount;
