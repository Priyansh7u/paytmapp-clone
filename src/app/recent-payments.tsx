import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    FlatList,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getTransactions, Transaction } from "../storage/transactionStorage";

// Helper to get initials for non-business avatars
const getInitials = (name: string) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
};

// Helper to check if a contact is verified based on the image
const isVerified = (name: string) => {
  const normalized = name.toLowerCase();
  return normalized.includes("naveen") || normalized.includes("nitin");
};

// Smart configuration for avatars to match the screenshot perfectly
const getAvatarConfig = (name: string) => {
  const normalized = name.trim().toLowerCase();

  // Handle specific Business types from the image
  if (normalized.includes("garments")) {
    return {
      isBusiness: true,
      showBusinessBadge: false, // Bansal Garments has NO business badge under it in screenshot
      bgColor: "#FCECCF", // Soft yellow-orange cream matching image
      type: "bags",
      initials: "",
      textColor: "",
    };
  }
  if (normalized.includes("kamla")) {
    return {
      isBusiness: true,
      showBusinessBadge: true,
      bgColor: "#FCECCF",
      type: "basket",
      initials: "",
      textColor: "",
    };
  }
  if (normalized.includes("dhramjeet")) {
    return {
      isBusiness: true,
      showBusinessBadge: true,
      bgColor: "#FCECCF",
      type: "bags",
      initials: "",
      textColor: "",
    };
  }
  if (normalized.includes("shalini")) {
    return {
      isBusiness: true,
      showBusinessBadge: true,
      bgColor: "#FCECCF",
      type: "basket",
      initials: "",
      textColor: "",
    };
  }

  // Exact matching for personal profiles
  let bgColor = "#E8F0FE";
  let textColor = "#1A73E8";

  if (normalized.includes("naveen")) {
    bgColor = "#B6EBE0"; // Teal matching image
    textColor = "#0EA57A";
  } else if (normalized.includes("kuldeep")) {
    bgColor = "#C8E6C9"; // Green matching image
    textColor = "#1EA22A";
  } else if (normalized.includes("nitin")) {
    bgColor = "#F8C8D4"; // Pink matching image
    textColor = "#D81B60";
  }

  return {
    isBusiness: false,
    showBusinessBadge: false,
    bgColor,
    textColor,
    initials: getInitials(name),
    type: "initials",
  };
};

export default function RecentPaymentsScreen() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAbcActive, setIsAbcActive] = useState(true);
  const [starredTransactions, setStarredTransactions] = useState<
    Record<string, boolean>
  >({});

  const loadData = useCallback(async () => {
    const txs = await getTransactions();
    setTransactions(txs);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // Toggle Star state locally
  const toggleStar = (txnId: string) => {
    setStarredTransactions((prev) => ({
      ...prev,
      [txnId]: !prev[txnId],
    }));
  };

  // Live filter transactions based on search query
  const filteredTransactions = transactions.filter((item) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      (item.merchantName && item.merchantName.toLowerCase().includes(query)) ||
      (item.upiId && item.upiId.toLowerCase().includes(query))
    );
  });

  // Custom Avatar Renderer to build high fidelity replicas of the merchant icons
  const renderAvatarInner = (
    type: string,
    initials: string,
    textColor: string,
  ) => {
    if (type === "bags") {
      return (
        <View style={styles.bagsContainer}>
          <MaterialIcons
            name="local-mall"
            size={22}
            color="#1A73E8"
            style={{ marginRight: -8, zIndex: 1 }}
          />
          <MaterialIcons name="local-mall" size={18} color="#F4B400" />
        </View>
      );
    }
    if (type === "basket") {
      return (
        <View style={styles.basketContainer}>
          <MaterialIcons name="shopping-basket" size={22} color="#1A73E8" />
          <View style={styles.basketYellowDot} />
        </View>
      );
    }
    return (
      <Text style={[styles.avatarText, { color: textColor }]}>{initials}</Text>
    );
  };

  const renderItem = ({ item }: { item: Transaction }) => {
    const name = item.merchantName || "Unknown";
    const config = getAvatarConfig(name);
    const hasVerifiedBadge = isVerified(name);
    const isStarred = !!starredTransactions[item.txnId];

    const isReceived =
      item.status?.toLowerCase() === "received" ||
      item.amount.toString().includes("+");
    const actionText = isReceived ? "Received on" : "Sent on";

    return (
      <View style={styles.listItemWrapper}>
        <TouchableOpacity
          style={styles.listItem}
          activeOpacity={0.7}
          onPress={() => {
            router.push({
              pathname: "/chat-payment",
              params: {
                txnId: item.txnId,
                merchantName: item.merchantName,
                upiId: item.upiId,
                amount: item.amount.toString(),
                date: item.date,
                status: item.status,
                bank: item.bank,
                payer: item.payer,
              },
            });
          }}
        >
          <View style={styles.leftContainer}>
            {/* Avatar Area with dynamic bottom-overlapping Business Badge */}
            <View style={styles.avatarWrapper}>
              <View
                style={[
                  styles.avatarCircle,
                  { backgroundColor: config.bgColor },
                ]}
              >
                {renderAvatarInner(
                  config.type,
                  config.initials,
                  config.textColor,
                )}
              </View>
              {config.isBusiness && config.showBusinessBadge && (
                <View style={styles.businessBadge}>
                  <Text style={styles.businessBadgeText}>Business</Text>
                </View>
              )}
            </View>

            {/* Texts Info Section */}
            <View style={styles.textContainer}>
              <View style={styles.nameRow}>
                <Text style={styles.merchantName} numberOfLines={1}>
                  {name}
                </Text>
                {hasVerifiedBadge && (
                  <MaterialIcons
                    name="verified"
                    size={16}
                    color="#0B57D0"
                    style={styles.verifiedIcon}
                  />
                )}
              </View>

              <Text style={styles.upiId} numberOfLines={1}>
                {item.upiId}
              </Text>

              <View style={styles.detailRow}>
                <View style={styles.rupeeIcon}>
                  <Text style={styles.rupeeIconText}>₹</Text>
                </View>
                <Text style={styles.dateText}>
                  {item.amount} {actionText} {item.date}
                </Text>
              </View>
            </View>
          </View>

          {/* Star Button */}
          <TouchableOpacity
            activeOpacity={0.6}
            style={styles.starButton}
            onPress={() => toggleStar(item.txnId)}
          >
            <MaterialIcons
              name={isStarred ? "star" : "star-border"}
              size={26}
              color={isStarred ? "#F4B400" : "#5F6368"}
            />
          </TouchableOpacity>
        </TouchableOpacity>
        <View style={styles.divider} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F6F6F6" />

      {/* Top Header & Search Area (Light Grey Background) */}
      <View style={styles.topSection}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={26} color="#1F1F1F" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Messages</Text>
        </View>

        {/* Fully Functional Search Bar */}
        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search"
            placeholderTextColor="#7C8089"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />

          {/* Toggle Controls (ABC / 123) */}
          <View style={styles.searchToggleContainer}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setIsAbcActive(true)}
              style={[
                styles.togglePill,
                isAbcActive && styles.activeTogglePill,
              ]}
            >
              <Text
                style={[
                  styles.toggleText,
                  isAbcActive
                    ? styles.activeToggleText
                    : styles.inactiveToggleText,
                ]}
              >
                ABC
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setIsAbcActive(false)}
              style={[
                styles.togglePill,
                !isAbcActive && styles.activeTogglePill,
              ]}
            >
              <Text
                style={[
                  styles.toggleText,
                  !isAbcActive
                    ? styles.activeToggleText
                    : styles.inactiveToggleText,
                ]}
              >
                123
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* List Content Area (White Rounded Card Background) */}
      <View style={styles.bottomSection}>
        <FlatList
          data={filteredTransactions}
          keyExtractor={(item) => item.txnId}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            filteredTransactions.length > 0 ? (
              <Text style={styles.sectionHeader}>Recent Payments</Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No recent payments found</Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F6F6F6",
  },
  topSection: {
    backgroundColor: "#F6F6F6",
    paddingBottom: 16,
  },
  bottomSection: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "600",
    color: "#1F1F1F",
  },
  searchBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    paddingLeft: 20,
    paddingRight: 6,
    height: 56,
    borderRadius: 28,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#1C1E21",
    fontWeight: "400",
    paddingVertical: 0,
  },
  searchToggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F0F0",
    padding: 3,
    borderRadius: 24,
  },
  togglePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  activeTogglePill: {
    backgroundColor: "#1F1F1F",
  },
  toggleText: {
    fontSize: 12,
    fontWeight: "600",
  },
  activeToggleText: {
    color: "#FFFFFF",
  },
  inactiveToggleText: {
    color: "#5F6368",
  },
  listContent: {
    paddingBottom: 40,
    paddingTop: 10,
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1F1F1F",
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
  },
  listItemWrapper: {
    backgroundColor: "#FFFFFF",
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  leftContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarWrapper: {
    position: "relative",
    alignItems: "center",
    marginRight: 16,
    // Provide slight bottom padding to keep badge inside bounds naturally
    paddingBottom: 4,
  },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "600",
  },
  bagsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  basketContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  basketYellowDot: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#F4B400",
  },
  businessBadge: {
    position: "absolute",
    bottom: -6,
    alignSelf: "center",
    backgroundColor: "#E6F4EA",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  businessBadgeText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#137333",
  },
  textContainer: {
    flex: 1,
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  merchantName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#1F1F1F",
    maxWidth: "88%",
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  upiId: {
    fontSize: 14,
    color: "#444746",
    marginTop: 2,
    fontWeight: "400",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  rupeeIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#1EA22A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 6,
  },
  rupeeIconText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 12,
  },
  dateText: {
    fontSize: 14,
    color: "#5F6368",
    fontWeight: "400",
  },
  starButton: {
    padding: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#F2F2F4",
    marginLeft: 90, // Align divider beneath the text, matching typical Material lists
    marginRight: 20,
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#7C8089",
  },
});
