import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    Alert,
    RefreshControl,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SwipeListView } from "react-native-swipe-list-view";
// ✅ NEW: Sound and Haptics
import * as Haptics from "expo-haptics";

import {
    clearNotifications,
    deleteNotification,
    getNotifications,
    markAllAsRead,
    markAsRead,
    Notification,
    NOTIFICATION_PRIORITY,
} from "../storage/notificationStorage";

const getNotificationConfig = (type: string) => {
  const priority = NOTIFICATION_PRIORITY[type]?.priority || "normal";

  let icon = "notifications",
    color = "#002970";

  switch (type) {
    case "PAYMENT_SUCCESS":
      icon = "check-circle";
      color = "#14AE5C";
      break;
    case "PAYMENT_FAILED":
      icon = "cancel";
      color = "#D32F2F";
      break;
    case "MONEY_ADDED":
      icon = "add-circle";
      color = "#00BAF2";
      break;
    case "MONEY_RECEIVED":
      icon = "arrow-downward";
      color = "#14AE5C";
      break;
    case "BANK_ADDED":
      icon = "account-balance";
      color = "#00BAF2";
      break;
    case "BANK_REMOVED":
      icon = "delete";
      color = "#D32F2F";
      break;
    case "PRIMARY_BANK_CHANGED":
      icon = "star";
      color = "#F5A623";
      break;
    case "SECURITY":
      icon = "security";
      color = "#FF5722";
      break;
  }
  return { icon, color, priority };
};

const getRelativeTime = (timestamp: number) => {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    const data = await getNotifications();
    setNotifications(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleMarkAsRead = async (id: string) => {
    // ✅ Haptics on read
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await markAsRead(id);
    await loadNotifications();
  };

  const handleMarkAllAsRead = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await markAllAsRead();
    await loadNotifications();
  };

  const handleDelete = async (id: string) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await deleteNotification(id);
    await loadNotifications();
  };

  const handleClearAll = async () => {
    Alert.alert(
      "Clear All",
      "Are you sure you want to clear all notifications?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            await clearNotifications();
            await loadNotifications();
          },
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: Notification }) => {
    const config = getNotificationConfig(item.type);

    return (
      <TouchableOpacity
        style={[styles.notificationItem, !item.isRead && styles.unreadItem]}
        onPress={() => handleMarkAsRead(item.id)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: config.color + "1A" },
          ]}
        >
          <MaterialIcons
            name={config.icon as any}
            size={22}
            color={config.color}
          />
        </View>
        <View style={styles.notificationContent}>
          <View style={styles.notificationHeader}>
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.notificationTitle,
                  !item.isRead && styles.unreadTitle,
                ]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              {item.isCritical && (
                <View style={styles.criticalBadge}>
                  <Text style={styles.criticalText}>Critical</Text>
                </View>
              )}
            </View>
            <Text style={styles.notificationTime}>
              {getRelativeTime(item.timestamp)}
            </Text>
          </View>
          <Text style={styles.notificationMessage} numberOfLines={2}>
            {item.message}
          </Text>
        </View>
        {!item.isRead && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  const renderHiddenItem = ({ item }: { item: Notification }) => (
    <View style={styles.rowBack}>
      <TouchableOpacity
        style={styles.backRightBtn}
        onPress={() => handleDelete(item.id)}
      >
        <MaterialIcons name="delete-outline" size={26} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Paytm Styled Header */}
      <View style={styles.headerContainer}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <MaterialIcons name="arrow-back" size={24} color="#1D252D" />
          </TouchableOpacity>

          <View style={styles.paytmLogoContainer}>
            <Text style={styles.logoPay}>pay</Text>
            <Text style={styles.logoTm}>tm</Text>
          </View>

          <TouchableOpacity
            onPress={handleMarkAllAsRead}
            style={styles.markReadBtn}
          >
            <Text style={styles.actionText}>Mark Read</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerTitle}>Notifications</Text>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconCircle}>
            <MaterialIcons
              name="notifications-none"
              size={48}
              color="#00BAF2"
            />
          </View>
          <Text style={styles.emptyText}>No New Notifications</Text>
          <Text style={styles.emptySub}>
            We will notify you when something arrives.
          </Text>
        </View>
      ) : (
        <SwipeListView
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          renderHiddenItem={renderHiddenItem}
          rightOpenValue={-80}
          disableRightSwipe
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#00BAF2"]} // Paytm Blue loader
            />
          }
          contentContainerStyle={styles.listContent}
          ListFooterComponent={
            <TouchableOpacity
              style={styles.clearAllBtn}
              onPress={handleClearAll}
              activeOpacity={0.7}
            >
              <Text style={styles.clearAllText}>Clear All Notifications</Text>
            </TouchableOpacity>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  headerContainer: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E8EDF3",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  backBtn: {
    padding: 4,
    marginLeft: -4,
  },
  paytmLogoContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logoPay: {
    fontSize: 22,
    fontWeight: "800",
    color: "#002970", // Paytm Dark Blue
    letterSpacing: -0.5,
  },
  logoTm: {
    fontSize: 22,
    fontWeight: "800",
    color: "#00BAF2", // Paytm Light Blue
    letterSpacing: -0.5,
  },
  markReadBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  actionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#00BAF2",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1D252D",
    letterSpacing: -0.3,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
    backgroundColor: "#FFFFFF",
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F0FBFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1D252D",
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    fontWeight: "400",
    color: "#505A64",
    textAlign: "center",
    lineHeight: 20,
  },
  listContent: {
    paddingBottom: 40,
    paddingTop: 8,
  },
  notificationItem: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  unreadItem: {
    backgroundColor: "#F4FAFD",
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  notificationContent: {
    flex: 1,
    justifyContent: "center",
  },
  notificationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1D252D",
  },
  unreadTitle: {
    fontWeight: "700",
    color: "#002970",
  },
  criticalBadge: {
    backgroundColor: "#FFF0F0",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: "#FFE0E0",
  },
  criticalText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#FF5146",
  },
  notificationTime: {
    fontSize: 12,
    fontWeight: "400",
    color: "#8F98A0",
  },
  notificationMessage: {
    fontSize: 13,
    fontWeight: "400",
    color: "#505A64",
    lineHeight: 18,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#00BAF2",
    marginLeft: 10,
    alignSelf: "center",
  },
  rowBack: {
    flex: 1,
    alignItems: "flex-end",
    backgroundColor: "#F3F4F6",
  },
  backRightBtn: {
    width: 80,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FF5146", // Paytm Red
  },
  clearAllBtn: {
    marginTop: 24,
    marginHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8EDF3",
  },
  clearAllText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FF5146",
  },
});
