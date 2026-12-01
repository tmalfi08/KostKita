const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Review = sequelize.define('Review', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  property_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  contract_id: { type: DataTypes.INTEGER, allowNull: true },
  rating: { type: DataTypes.INTEGER, allowNull: false },
  comment: { type: DataTypes.TEXT, allowNull: false },
  admin_reply: { type: DataTypes.TEXT, allowNull: true },
  is_hidden: { type: DataTypes.BOOLEAN, defaultValue: false },
}, {
  tableName: 'reviews',
  timestamps: true,
});

module.exports = Review;
