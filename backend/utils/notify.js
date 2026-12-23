import Notification from "../Models/notification.model.js";

export async function createNotification({
  recipientId,
  title,
  message,
  type = "system",
  relatedId = null,
}) {
  try {
    if (!recipientId || !title || !message) return null;
    return await Notification.create({
      recipientId,
      title: String(title).slice(0, 100),
      message: String(message).slice(0, 500),
      type,
      relatedId,
    });
  } catch (error) {
    console.error("Failed to create notification:", error.message);
    return null;
  }
}

export async function createBulkNotifications(recipientIds, payload) {
  try {
    if (!Array.isArray(recipientIds) || recipientIds.length === 0) return;
    const docs = recipientIds.map((recipientId) => ({
      recipientId,
      title: String(payload.title).slice(0, 100),
      message: String(payload.message).slice(0, 500),
      type: payload.type || "system",
      relatedId: payload.relatedId || null,
    }));
    await Notification.insertMany(docs, { ordered: false });
  } catch (error) {
    console.error("Failed to create bulk notifications:", error.message);
  }
}
