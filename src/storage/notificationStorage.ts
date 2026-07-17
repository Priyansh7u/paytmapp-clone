import AsyncStorage from "@react-native-async-storage/async-storage";

const NOTIFICATIONS_KEY = "NOVAPAY_NOTIFICATIONS";
const MAX_NOTIFICATIONS = 100; // Limit storage

export interface Notification {
  id: string;
  title: string;
  message: string;
  type:
    | "PAYMENT_SUCCESS"
    | "PAYMENT_FAILED"
    | "MONEY_ADDED"
    | "MONEY_RECEIVED"
    | "BANK_ADDED"
    | "BANK_REMOVED"
    | "PRIMARY_BANK_CHANGED"
    | "UPI_ADDED"
    | "UPI_REMOVED"
    | "SECURITY"
    | "SYSTEM";
  isRead: boolean;
  isCritical?: boolean; // For Priority Badge
  timestamp: number;
  date: string;
  metadata?: {
    txnId?: string;
    amount?: number;
    merchantName?: string;
  };
}

// Notification Priority Config
export const NOTIFICATION_PRIORITY: Record<string, { priority: "low" | "normal" | "high"; sound: string }> = {
  PAYMENT_SUCCESS: { priority: "normal", sound: "success" },
  PAYMENT_FAILED: { priority: "high", sound: "fail" },
  MONEY_ADDED: { priority: "normal", sound: "add" },
  BANK_REMOVED: { priority: "high", sound: "remove" },
  SECURITY: { priority: "high", sound: "alert" },
};

export function generateNotificationId(): string {
  return "NOTIF" + Date.now() + Math.floor(Math.random() * 100000);
}

export async function getNotifications(): Promise<Notification[]> {
  try {
    const data = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
    if (!data) return [];
    
    // ✅ Auto-cleanup: Remove notifications older than 7 days
    const notifications = JSON.parse(data);
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const filtered = notifications.filter((n: Notification) => n.timestamp > sevenDaysAgo);
    
    if (filtered.length !== notifications.length) {
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(filtered));
    }
    
    return filtered;
  } catch (error) {
    console.error("Error reading notifications:", error);
    return [];
  }
}

export async function saveNotification(
  notification: Omit<Notification, "id" | "isRead" | "timestamp" | "date" | "isCritical">,
): Promise<void> {
  try {
    const history = await getNotifications();
    const timestamp = Date.now();
    const priorityConfig = NOTIFICATION_PRIORITY[notification.type];

    const newNotification: Notification = {
      id: generateNotificationId(),
      ...notification,
      isRead: false,
      isCritical: priorityConfig?.priority === "high",
      timestamp,
      date: new Date(timestamp).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };

    history.unshift(newNotification);
    
    // ✅ Limit storage to prevent performance issues
    if (history.length > MAX_NOTIFICATIONS) {
      history.splice(MAX_NOTIFICATIONS);
    }
    
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(history));
  } catch (error) {
    console.error("Error saving notification:", error);
  }
}

export async function markAsRead(id: string): Promise<boolean> {
  try {
    const history = await getNotifications();
    const index = history.findIndex((n) => n.id === id);
    if (index === -1) return false;
    history[index].isRead = true;
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(history));
    return true;
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return false;
  }
}

export async function markAllAsRead(): Promise<void> {
  try {
    const history = await getNotifications();
    const updated = history.map((n) => ({ ...n, isRead: true }));
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("Error marking all as read:", error);
  }
}

export async function deleteNotification(id: string): Promise<boolean> {
  try {
    const history = await getNotifications();
    const filtered = history.filter((n) => n.id !== id);
    if (filtered.length === history.length) return false;
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(filtered));
    return true;
  } catch (error) {
    console.error("Error deleting notification:", error);
    return false;
  }
}

export async function clearNotifications(): Promise<void> {
  try {
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([]));
  } catch (error) {
    console.error("Error clearing notifications:", error);
  }
}

export async function getUnreadCount(): Promise<number> {
  try {
    const history = await getNotifications();
    return history.filter((n) => !n.isRead).length;
  } catch (error) {
    console.error("Error getting unread count:", error);
    return 0;
  }
}

// ✅ NEW: Get Critical Notifications Count
export async function getCriticalCount(): Promise<number> {
  try {
    const history = await getNotifications();
    return history.filter((n) => n.isCritical && !n.isRead).length;
  } catch (error) {
    console.error("Error getting critical count:", error);
    return 0;
  }
}