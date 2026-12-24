export async function dispatchNotificationPush(notificationType: string, entityId: string, recipientId?: string) {
  try {
    await fetch("/api/notifications/dispatch", {
      method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notification_type: notificationType, entity_id: entityId, recipient_id: recipientId }),
    });
  } catch { /* The in-app notification remains available if push delivery is offline. */ }
}
