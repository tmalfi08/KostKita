const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PropertyReport = sequelize.define('PropertyReport', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  category: { type: DataTypes.STRING, defaultValue: 'PROPERTY' }, // PROPERTY | TRANSACTION
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.STRING, defaultValue: 'OPEN' }, // OPEN, IN_PROGRESS, RESOLVED, ESCALATED
  admin_response: { type: DataTypes.TEXT, allowNull: true },
  super_admin_notes: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'property_reports',
  timestamps: true,
});

module.exports = PropertyReport;
