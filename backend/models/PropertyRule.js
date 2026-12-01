const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PropertyRule = sequelize.define('PropertyRule', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  rule_text: { type: DataTypes.STRING, allowNull: false },
}, {
  tableName: 'property_rules',
  timestamps: true,
});

module.exports = PropertyRule;
