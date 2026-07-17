import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    Dimensions,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// --- Storage ---
import { getBalance } from "../storage/balanceStorage";
import { getTransactions, Transaction } from "../storage/transactionStorage";

// --- Analytics Helper ---
import { calculateAnalytics } from "../utils/analyticsHelper";

const { width } = Dimensions.get("window");

export default function PassbookScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // States for Search, Filters, and Tabs
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("This Month"); // "This Month" | "Last Month"
  const [activeTab, setActiveTab] = useState("ALL"); // "ALL" | "MONEY IN" | "MONEY OUT"

  const loadData = useCallback(async () => {
    const txs = await getTransactions();
    const bal = await getBalance();
    setTransactions(txs);
    setBalance(bal);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // --- Memoized Analytics ---
  const analytics = useMemo(
    () => calculateAnalytics(transactions, balance),
    [transactions, balance],
  );

  // --- Filtering & Deduplication Logic ---
  const displayedTransactions = useMemo(() => {
    // 1. Deduplicate
    const uniqueTransactions = Array.from(
      new Map(transactions.map((item) => [item.txnId, item])).values(),
    );

    let filtered = uniqueTransactions;

    // 2. Apply Tab Filter (Money In / Money Out)
    if (activeTab === "MONEY IN") {
      filtered = filtered.filter((txn) => {
        const name = txn.merchantName?.toLowerCase() || "";
        return name.includes("add") || name.includes("receive");
      });
    } else if (activeTab === "MONEY OUT") {
      filtered = filtered.filter((txn) => {
        const name = txn.merchantName?.toLowerCase() || "";
        return !(name.includes("add") || name.includes("receive"));
      });
    }

    // 3. Apply Search Filter
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((txn) =>
        txn.merchantName?.toLowerCase().includes(query),
      );
    }

    // 4. Apply Month Filter (Placeholder logic for your dates)
    if (monthFilter === "Last Month") {
      // Example: filtered = filtered.filter(txn => isLastMonth(txn.date));
    }

    return filtered;
  }, [transactions, searchQuery, monthFilter, activeTab]);

  // Helper to determine icons based on merchant name
  const getTransactionIcon = (name: string = "") => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes("add") || lowerName.includes("added"))
      return "account-balance-wallet";
    if (lowerName.includes("receive")) return "arrow-downward";
    if (lowerName.includes("electricity") || lowerName.includes("power"))
      return "lightbulb-outline";
    if (lowerName.includes("mobile") || lowerName.includes("recharge"))
      return "smartphone";
    return "arrow-upward";
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* --- HEADER --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#111111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Passbook</Text>
        <TouchableOpacity style={styles.iconBtn}>
          <MaterialIcons name="tune" size={24} color="#111111" />
        </TouchableOpacity>
      </View>

      {/* --- TABS --- */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "ALL" && styles.activeTab]}
          onPress={() => setActiveTab("ALL")}
        >
          <Text
            style={activeTab === "ALL" ? styles.activeTabText : styles.tabText}
          >
            ALL
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "MONEY IN" && styles.activeTab]}
          onPress={() => setActiveTab("MONEY IN")}
        >
          <Text
            style={
              activeTab === "MONEY IN" ? styles.activeTabText : styles.tabText
            }
          >
            MONEY IN
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "MONEY OUT" && styles.activeTab]}
          onPress={() => setActiveTab("MONEY OUT")}
        >
          <Text
            style={
              activeTab === "MONEY OUT" ? styles.activeTabText : styles.tabText
            }
          >
            MONEY OUT
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#00BAF2"]}
          />
        }
      >
        {/* --- BALANCE CARD --- */}
        <View style={styles.balanceContainer}>
          <View style={styles.balanceTopRow}>
            <Text style={styles.balanceLabel}>Paytm Balance</Text>
            <MaterialIcons
              name="keyboard-arrow-down"
              size={18}
              color="#111111"
            />
          </View>
          <View style={styles.balanceBottomRow}>
            <Text style={styles.balanceAmount}>
              ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </Text>
            <TouchableOpacity style={styles.viewLimitBtn}>
              <Text style={styles.viewLimitText}>View Wallet Limits</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* --- FILTERS --- */}
        <View style={styles.filtersRow}>
          <TouchableOpacity
            style={styles.monthFilterBtn}
            onPress={() =>
              setMonthFilter((prev) =>
                prev === "This Month" ? "Last Month" : "This Month",
              )
            }
          >
            <MaterialIcons name="calendar-today" size={16} color="#00BAF2" />
            <Text style={styles.monthFilterText}>{monthFilter}</Text>
            <MaterialIcons
              name="keyboard-arrow-down"
              size={16}
              color="#00BAF2"
            />
          </TouchableOpacity>

          <View style={styles.searchBox}>
            <MaterialIcons name="search" size={20} color="#8F9BB3" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search"
              placeholderTextColor="#8F9BB3"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
            />
          </View>
        </View>

        {/* --- MONEY IN / OUT SUMMARY --- */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHalf}>
            <Text style={styles.summaryLabel}>Money In</Text>
            <Text style={styles.summaryMoneyIn}>
              ₹{analytics.thisMonth.received.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryHalf}>
            <Text style={styles.summaryLabel}>Money Out</Text>
            <Text style={styles.summaryMoneyOut}>
              ₹{analytics.thisMonth.sent.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {/* --- TRANSACTIONS LIST --- */}
        {displayedTransactions.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>
                {monthFilter === "This Month" ? "Recent" : "Past"}
              </Text>
            </View>

            {displayedTransactions.map((txn, index) => {
              const isCredit =
                txn.merchantName?.toLowerCase().includes("add") ||
                txn.merchantName?.toLowerCase().includes("receive");
              const iconName = getTransactionIcon(txn.merchantName);

              return (
                <View key={txn.txnId || index.toString()} style={styles.txnRow}>
                  <View style={styles.txnIconWrapper}>
                    <MaterialIcons name={iconName} size={22} color="#00BAF2" />
                  </View>

                  <View style={styles.txnMiddle}>
                    <Text style={styles.txnTitle} numberOfLines={1}>
                      {txn.merchantName}
                    </Text>
                    <Text style={styles.txnSubtitle} numberOfLines={1}>
                      {isCredit
                        ? "From Linked Bank"
                        : `UPI ID: ${txn.merchantName?.split(" ")[0].toLowerCase()}@paytm`}
                    </Text>
                    <Text style={styles.txnTime}>{txn.date}</Text>
                  </View>

                  <View style={styles.txnRight}>
                    <Text
                      style={[
                        styles.txnAmount,
                        isCredit ? styles.amountCredit : styles.amountDebit,
                      ]}
                    >
                      {isCredit ? "+" : "-"} ₹
                      {txn.amount.toLocaleString("en-IN")}
                    </Text>
                  </View>

                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    color="#C4C4C4"
                  />
                </View>
              );
            })}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No transactions found.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  iconBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111111",
  },

  /* Tabs */
  tabsContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#EAEAEA",
    backgroundColor: "#FFFFFF",
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  activeTab: {
    borderBottomWidth: 3,
    borderBottomColor: "#00BAF2",
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#111111",
  },
  activeTabText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#00BAF2",
  },

  scrollContent: {
    paddingBottom: 24, // Reduced since bottom bar is removed
  },

  /* Balance Card */
  balanceContainer: {
    backgroundColor: "#F4F8FB",
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
  },
  balanceTopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111111",
    marginRight: 4,
  },
  balanceBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111111",
  },
  viewLimitBtn: {
    borderWidth: 1,
    borderColor: "#00BAF2",
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  viewLimitText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#00BAF2",
  },

  /* Filters */
  filtersRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
  },
  monthFilterBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EAEAEA",
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginRight: 12,
    backgroundColor: "#FFFFFF",
  },
  monthFilterText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#00BAF2",
    marginHorizontal: 6,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EAEAEA",
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111111",
    marginLeft: 8,
    paddingVertical: 4,
  },

  /* Summary Card */
  summaryCard: {
    flexDirection: "row",
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 16,
    alignItems: "center",
  },
  summaryHalf: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#EAEAEA",
  },
  summaryLabel: {
    fontSize: 13,
    color: "#111111",
    fontWeight: "600",
    marginBottom: 6,
  },
  summaryMoneyIn: {
    fontSize: 16,
    fontWeight: "700",
    color: "#00B75F",
  },
  summaryMoneyOut: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111111",
  },

  /* Section Header */
  sectionHeader: {
    backgroundColor: "#F5F6F8",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sectionHeaderText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111111",
  },

  /* Transaction Items */
  txnRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F5F6F8",
  },
  txnIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  txnMiddle: {
    flex: 1,
    justifyContent: "center",
  },
  txnTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111111",
    marginBottom: 3,
  },
  txnSubtitle: {
    fontSize: 13,
    color: "#73828F",
    marginBottom: 3,
  },
  txnTime: {
    fontSize: 12,
    color: "#A0AAB4",
  },
  txnRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    marginRight: 8,
  },
  txnAmount: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 4,
  },
  amountCredit: {
    color: "#00B75F",
  },
  amountDebit: {
    color: "#111111",
  },

  emptyState: {
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyStateText: {
    fontSize: 14,
    color: "#8F9BB3",
  },
});
