const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Property = sequelize.define('Property', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  owner_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: false },
  province: { type: DataTypes.STRING, allowNull: true },
  city: { type: DataTypes.STRING, allowNull: false },
  district: { type: DataTypes.STRING, allowNull: true },
  subdistrict: { type: DataTypes.STRING, allowNull: true },
  postal_code: { type: DataTypes.STRING, allowNull: true },
  latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  property_type: { type: DataTypes.STRING, defaultValue: 'Kos Eksklusif' },
  gender_type: { type: DataTypes.STRING, defaultValue: 'CAMPUR' },
  starting_price: { type: DataTypes.INTEGER, defaultValue: 0 },
  main_image: { type: DataTypes.STRING, allowNull: true },
  rules: { type: DataTypes.TEXT, allowNull: true },
  contact_phone: { type: DataTypes.STRING, allowNull: true },
  contact_name: { type: DataTypes.STRING, allowNull: true },
  status: { type: DataTypes.STRING, defaultValue: 'DRAFT', allowNull: false },
  rejection_reason: { type: DataTypes.TEXT, allowNull: true },
  is_archived: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
  tableName: 'properties',
  timestamps: true,
  paranoid: true,
});

module.exports = Property;
