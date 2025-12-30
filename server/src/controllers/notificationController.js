const db = require('../models');

async function listNotifications(req, res) {
  try {
    const userId = req.currentUser?.id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const { limit = 20, offset = 0, unread } = req.query;
    const where = { recipient_id: userId };
    if (unread === '1' || unread === 'true') where.read = false;
    
    const notifications = await db.Notification.findAll({
      where,
      order: [['created_at', 'DESC']],
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
      include: [
        {
          model: db.User,
          as: 'actor',
          attributes: ['id', 'fullname', 'email'],
          required: false
        }
      ]
    });
    
    // Only include link field for task_assigned notifications
    const formattedNotifications = notifications.map(notification => {
      const notificationData = notification.toJSON();
      // Remove link field if it's not a task assignment notification
      if (notificationData.type !== 'task_assigned') {
        delete notificationData.link;
      }
      return notificationData;
    });
    
    return res.json({ data: formattedNotifications });
  } catch (error) {
    console.error("List notifications error:", error);
    return res.status(500).json({ message: "Failed to fetch notifications" });
  }
}

async function markRead(req, res) {
  try {
    const userId = req.currentUser?.id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    const { id } = req.params;
    const n = await db.Notification.findOne({ where: { id, recipient_id: userId } });
    if (!n) return res.status(404).json({ message: 'Not found' });
    await n.update({ read: true });
    return res.json({ data: n });
  } catch (error) {
    console.error("Mark read error:", error);
    return res.status(500).json({ message: "Failed to mark notification as read" });
  }
}

module.exports = { listNotifications, markRead };