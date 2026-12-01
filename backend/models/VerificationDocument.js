const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const VerificationDocument = sequelize.define('VerificationDocument', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  verification_id: { type: DataTypes.INTEGER, allowNull: true },
  document_type: { type: DataTypes.STRING, allowNull: false },
  file_path: { type: DataTypes.STRING, allowNull: false },
  original_name: { type: DataTypes.STRING, allowNull: false },
  mime_type: { type: DataTypes.STRING, allowNull: true },
  file_size: { type: DataTypes.INTEGER, allowNull: true },
}, {
  tableName: 'verification_documents',
  timestamps: true,
});

module.exports = VerificationDocument;
