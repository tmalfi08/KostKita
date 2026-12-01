const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PropertyFacility = sequelize.define('PropertyFacility', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  facility_id: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'property_facilities',
  timestamps: true,
});

module.exports = PropertyFacility;
