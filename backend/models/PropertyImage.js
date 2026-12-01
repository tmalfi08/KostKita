const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PropertyImage = sequelize.define('PropertyImage', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  image_url: { type: DataTypes.STRING, allowNull: false },
  is_primary: { type: DataTypes.BOOLEAN, defaultValue: false },
  caption: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'property_images',
  timestamps: true,
});

module.exports = PropertyImage;
