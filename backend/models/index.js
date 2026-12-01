const { sequelize } = require('../config/database');
const User = require('./User');
const Kamar = require('./Kamar');
const Penghuni = require('./Penghuni');
const Pembayaran = require('./Pembayaran');
const Role = require('./Role');
const Permission = require('./Permission');
const RolePermission = require('./RolePermission');
const AdminVerification = require('./AdminVerification');
const VerificationDocument = require('./VerificationDocument');
const Property = require('./Property');
const ActivityLog = require('./ActivityLog');
const Setting = require('./Setting');
const Notification = require('./Notification');
const Facility = require('./Facility');
const PropertyFacility = require('./PropertyFacility');
const RoomFacility = require('./RoomFacility');
const PropertyImage = require('./PropertyImage');
const PropertyRule = require('./PropertyRule');
const Favorite = require('./Favorite');
const RentalRequest = require('./RentalRequest');
const RoomReservation = require('./RoomReservation');
const RentalContract = require('./RentalContract');
const Invoice = require('./Invoice');
const BankAccount = require('./BankAccount');
const PaymentTransaction = require('./PaymentTransaction');
const PaymentProof = require('./PaymentProof');
const PaymentGatewayTransaction = require('./PaymentGatewayTransaction');
const Review = require('./Review');
const PropertyReport = require('./PropertyReport');

// RBAC Relations
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id', otherKey: 'permission_id', as: 'permissions' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id', otherKey: 'role_id', as: 'roles' });

// Admin Verification Relations
User.hasMany(AdminVerification, { foreignKey: 'user_id', as: 'verifications' });
AdminVerification.belongsTo(User, { foreignKey: 'user_id', as: 'applicant' });
AdminVerification.belongsTo(User, { foreignKey: 'reviewer_id', as: 'reviewer' });

User.hasMany(VerificationDocument, { foreignKey: 'user_id', as: 'documents' });
VerificationDocument.belongsTo(User, { foreignKey: 'user_id', as: 'owner' });
AdminVerification.hasMany(VerificationDocument, { foreignKey: 'verification_id', as: 'documents' });
VerificationDocument.belongsTo(AdminVerification, { foreignKey: 'verification_id', as: 'verification' });

// Property Relations
User.hasMany(Property, { foreignKey: 'owner_id', as: 'properties' });
Property.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

Property.hasMany(Kamar, { foreignKey: 'property_id', as: 'rooms' });
Kamar.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
User.hasMany(Kamar, { foreignKey: 'owner_id', as: 'ownedRooms' });
Kamar.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

// Relasi Kamar - Penghuni
Kamar.hasMany(Penghuni, { foreignKey: 'kamar_id', as: 'penghuniList' });
Penghuni.belongsTo(Kamar, { foreignKey: 'kamar_id', as: 'kamar' });
Property.hasMany(Penghuni, { foreignKey: 'property_id', as: 'penghuniList' });
Penghuni.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
User.hasMany(Penghuni, { foreignKey: 'user_id', as: 'residentProfiles' });
Penghuni.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Relasi Penghuni - Pembayaran
Penghuni.hasMany(Pembayaran, { foreignKey: 'penghuni_id', as: 'pembayaranList' });
Pembayaran.belongsTo(Penghuni, { foreignKey: 'penghuni_id', as: 'penghuni' });
Property.hasMany(Pembayaran, { foreignKey: 'property_id', as: 'pembayaranList' });
Pembayaran.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

// Activity Logs & Notifications
User.hasMany(ActivityLog, { foreignKey: 'user_id', as: 'activityLogs' });
ActivityLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Property Facilities, Room Facilities, Images & Rules
Property.belongsToMany(Facility, { through: PropertyFacility, foreignKey: 'property_id', otherKey: 'facility_id', as: 'facilities' });
Facility.belongsToMany(Property, { through: PropertyFacility, foreignKey: 'facility_id', otherKey: 'property_id', as: 'properties' });

Kamar.belongsToMany(Facility, { through: RoomFacility, foreignKey: 'room_id', otherKey: 'facility_id', as: 'facilities' });
Facility.belongsToMany(Kamar, { through: RoomFacility, foreignKey: 'facility_id', otherKey: 'room_id', as: 'rooms' });

Property.hasMany(PropertyImage, { foreignKey: 'property_id', as: 'images' });
PropertyImage.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

Property.hasMany(PropertyRule, { foreignKey: 'property_id', as: 'ruleItems' });
PropertyRule.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

User.hasMany(Favorite, { foreignKey: 'user_id', as: 'favorites' });
Favorite.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Property.hasMany(Favorite, { foreignKey: 'property_id', as: 'favorites' });
Favorite.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

// Rental Requests, Reservations, Contracts, Invoices
Property.hasMany(RentalRequest, { foreignKey: 'property_id', as: 'rentalRequests' });
RentalRequest.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
Kamar.hasMany(RentalRequest, { foreignKey: 'room_id', as: 'rentalRequests' });
RentalRequest.belongsTo(Kamar, { foreignKey: 'room_id', as: 'room' });
User.hasMany(RentalRequest, { foreignKey: 'user_id', as: 'rentalRequests' });
RentalRequest.belongsTo(User, { foreignKey: 'user_id', as: 'tenant' });
RentalRequest.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

RentalRequest.hasOne(RoomReservation, { foreignKey: 'rental_request_id', as: 'reservation' });
RoomReservation.belongsTo(RentalRequest, { foreignKey: 'rental_request_id', as: 'rentalRequest' });
Kamar.hasMany(RoomReservation, { foreignKey: 'room_id', as: 'reservations' });
RoomReservation.belongsTo(Kamar, { foreignKey: 'room_id', as: 'room' });

Property.hasMany(RentalContract, { foreignKey: 'property_id', as: 'contracts' });
RentalContract.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
Kamar.hasMany(RentalContract, { foreignKey: 'room_id', as: 'contracts' });
RentalContract.belongsTo(Kamar, { foreignKey: 'room_id', as: 'room' });
User.hasMany(RentalContract, { foreignKey: 'user_id', as: 'contracts' });
RentalContract.belongsTo(User, { foreignKey: 'user_id', as: 'tenant' });
RentalContract.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

RentalRequest.hasMany(Invoice, { foreignKey: 'rental_request_id', as: 'invoices' });
Invoice.belongsTo(RentalRequest, { foreignKey: 'rental_request_id', as: 'rentalRequest' });
RentalContract.hasMany(Invoice, { foreignKey: 'contract_id', as: 'invoices' });
Invoice.belongsTo(RentalContract, { foreignKey: 'contract_id', as: 'contract' });
Property.hasMany(Invoice, { foreignKey: 'property_id', as: 'invoices' });
Invoice.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
User.hasMany(Invoice, { foreignKey: 'user_id', as: 'invoices' });
Invoice.belongsTo(User, { foreignKey: 'user_id', as: 'tenant' });

// Payments, Bank Accounts, Proofs & Gateway
User.hasMany(BankAccount, { foreignKey: 'owner_id', as: 'bankAccounts' });
BankAccount.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

Invoice.hasMany(PaymentTransaction, { foreignKey: 'invoice_id', as: 'transactions' });
PaymentTransaction.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });
User.hasMany(PaymentTransaction, { foreignKey: 'user_id', as: 'paymentTransactions' });
PaymentTransaction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Property.hasMany(PaymentTransaction, { foreignKey: 'property_id', as: 'paymentTransactions' });
PaymentTransaction.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });

PaymentTransaction.hasMany(PaymentProof, { foreignKey: 'payment_transaction_id', as: 'proofs' });
PaymentProof.belongsTo(PaymentTransaction, { foreignKey: 'payment_transaction_id', as: 'transaction' });
PaymentTransaction.hasOne(PaymentGatewayTransaction, { foreignKey: 'payment_transaction_id', as: 'gatewayTransaction' });
PaymentGatewayTransaction.belongsTo(PaymentTransaction, { foreignKey: 'payment_transaction_id', as: 'transaction' });

// Reviews & Reports
Property.hasMany(Review, { foreignKey: 'property_id', as: 'reviews' });
Review.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
User.hasMany(Review, { foreignKey: 'user_id', as: 'reviews' });
Review.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Property.hasMany(PropertyReport, { foreignKey: 'property_id', as: 'reports' });
PropertyReport.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
User.hasMany(PropertyReport, { foreignKey: 'user_id', as: 'reports' });
PropertyReport.belongsTo(User, { foreignKey: 'user_id', as: 'reporter' });

module.exports = {
  sequelize,
  User,
  Kamar,
  Penghuni,
  Pembayaran,
  Role,
  Permission,
  RolePermission,
  AdminVerification,
  VerificationDocument,
  Property,
  ActivityLog,
  Setting,
  Notification,
  Facility,
  PropertyFacility,
  RoomFacility,
  PropertyImage,
  PropertyRule,
  Favorite,
  RentalRequest,
  RoomReservation,
  RentalContract,
  Invoice,
  BankAccount,
  PaymentTransaction,
  PaymentProof,
  PaymentGatewayTransaction,
  Review,
  PropertyReport,
};
