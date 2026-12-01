const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AdminVerification = sequelize.define('AdminVerification', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  status: {
    type: DataTypes.STRING,
    defaultValue: 'PENDING_VERIFICATION',
    allowNull: false,
  },
  reviewer_id: { type: DataTypes.INTEGER, allowNull: true },
  notes: { type: DataTypes.TEXT, allowNull: true },
  rejection_reason: { type: DataTypes.TEXT, allowNull: true },
  reviewed_at: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'admin_verifications',
  timestamps: true,
});

module.exports = AdminVerification;
