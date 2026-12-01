const { ActivityLog, Notification, User } = require('../models');

async function logActivity({ userId = null, action, entityType = null, entityId = null, details = null, req = null }) {
  try {
    const ipAddress = req
      ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null
      : null;
    const userAgent = req ? req.headers['user-agent'] || null : null;

    await ActivityLog.create({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details: typeof details === 'string' ? details : details ? JSON.stringify(details) : null,
      ip_address: ipAddress,
      user_agent: userAgent,
    });
  } catch (err) {
    console.error('[AuditLogger] Failed to write activity log:', err.message);
  }
}

async function createNotification({ userId, title, message, type = 'INFO', link = null }) {
  try {
    return await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      link,
      is_read: false,
    });
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
}

async function notifySuperAdmins({ title, message, type = 'INFO', link = null }) {
  try {
    const superAdmins = await User.findAll({
      where: { role: 'SUPER_ADMIN', account_status: 'ACTIVE' },
      attributes: ['id'],
    });
    for (const sa of superAdmins) {
      await createNotification({ userId: sa.id, title, message, type, link });
    }
  } catch (err) {
    console.error('[Notification] Failed to notify super admins:', err.message);
  }
}

module.exports = { logActivity, createNotification, notifySuperAdmins };
