import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    FlatList,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    getTransactionById,
    getTransactions,
    Transaction,
} from "../storage/transactionStorage";

// Color Generator for Avatars
const getColorFromString = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = ["#FFB300", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4"];
  return colors[Math.abs(hash) % colors.length];
};

const getInitials = (name: string) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
};

export default function ChatPaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);

  const txnId = params.txnId as string;

  useEffect(() => {
    const fetchData = async () => {
      if (txnId) {
        const data = await getTransactionById(txnId);
        if (data) setTransaction(data);
      }

      const allTxns = await getTransactions();
      const displayUpi = (params.upiId as string) || transaction?.upiId || "";

      if (displayUpi) {
        const sameUpiTxns = allTxns.filter((txn) => txn.upiId === displayUpi);
        setAllTransactions(sameUpiTxns);
      }
    };
    fetchData();
  }, [txnId, params.upiId]);

  const displayMerchant =
    transaction?.merchantName ||
    (params.merchantName as string) ||
    "Bansal Garments";
  const displayUpi =
    transaction?.upiId || (params.upiId as string) || "q803720350@ybl";
  const displayAmount = transaction?.amount || Number(params.amount) || 500;
  const displayDate =
    transaction?.date || (params.date as string) || "29 Jun 2026";
  const displayStatus =
    transaction?.status || (params.status as string) || "SUCCESS";

  const avatarColor = getColorFromString(displayMerchant);
  const initials = getInitials(displayMerchant);

  const handlePaySecurely = () => {
    router.push({
      pathname: "/upi-pin",
      params: {
        merchantName: displayMerchant,
        upiId: displayUpi,
        amount: String(displayAmount),
      },
    });
  };

  // ✅ Fixed: Properly handle date formatting
  const formatTime = (timestamp: string | number | undefined): string => {
    if (!timestamp) return "";
    try {
      const date =
        typeof timestamp === "number"
          ? new Date(timestamp)
          : new Date(timestamp);

      if (isNaN(date.getTime())) return "";

      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return "";
    }
  };

  // ✅ Fixed: Format date for grouping with proper type handling
  const formatDate = (dateStr: string | number | undefined): string => {
    if (!dateStr) return "";
    try {
      const date =
        typeof dateStr === "number"
          ? new Date(dateStr)
          : new Date(String(dateStr));

      if (isNaN(date.getTime())) return String(dateStr);

      return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return String(dateStr || "");
    }
  };

  // ✅ Group transactions by date
  const groupedTransactions = allTransactions.reduce(
    (groups: { [key: string]: Transaction[] }, txn) => {
      const date = formatDate(txn.date || txn.timestamp);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(txn);
      return groups;
    },
    {},
  );

  const dateKeys = Object.keys(groupedTransactions).sort((a, b) => {
    const dateA = new Date(a);
    const dateB = new Date(b);
    if (isNaN(dateA.getTime()) || isNaN(dateB.getTime())) return 0;
    return dateA.getTime() - dateB.getTime();
  });

  const PaymentBubble = ({ txn }: { txn: Transaction }) => {
    const isSuccess = txn.status === "SUCCESS";
    const isCredit = txn.merchantName?.toLowerCase().includes("received");

    return (
      <View style={styles.paymentCardContainer}>
        <View style={styles.paymentCard}>
          <View style={styles.watermarkContainer}>
            <View style={styles.watermarkCircleOuter}>
              <View style={styles.watermarkCircleInner}>
                <Text style={styles.watermarkTextTop}>SEAL OF TRUST</Text>
                <Text style={styles.watermarkTextMiddle}>paytm</Text>
                <Text style={styles.watermarkTextBottom}>WE CARE</Text>
              </View>
            </View>
          </View>

          <View style={styles.cardContent}>
            <View style={styles.amountRow}>
              <Text style={styles.currencySymbol}>₹</Text>
              <Text style={styles.amountText}>{txn.amount}</Text>
              {isSuccess && (
                <MaterialIcons
                  name="verified"
                  size={22}
                  color="#00B970"
                  style={styles.greenTickBadge}
                />
              )}
            </View>

            <Text
              style={[styles.statusText, !isSuccess && { color: "#D32F2F" }]}
            >
              {isSuccess ? (isCredit ? "Received" : "Paid") : "Failed"}
            </Text>

            <Text style={styles.timeText}>
              {formatTime(txn.timestamp || txn.date)}
            </Text>
          </View>

          <View
            style={[
              styles.cardBottomStrip,
              !isSuccess && { backgroundColor: "#D32F2F" },
            ]}
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <MaterialIcons name="arrow-back" size={24} color="#000000" />
          </TouchableOpacity>
          <View style={styles.headerProfile}>
            <View
              style={[styles.headerAvatar, { backgroundColor: avatarColor }]}
            >
              <Text style={styles.headerAvatarText}>{initials}</Text>
            </View>
            <View style={styles.headerTextCol}>
              <Text style={styles.headerName} numberOfLines={1}>
                {displayMerchant}
              </Text>
              <Text style={styles.headerUpi} numberOfLines={1}>
                {displayUpi}
              </Text>
            </View>
          </View>
        </View>
        <TouchableOpacity style={styles.moreBtn}>
          <MaterialIcons name="more-vert" size={24} color="#000000" />
        </TouchableOpacity>
      </View>

      {/* Main Chat/Transaction Area */}
      {allTransactions.length > 0 ? (
        <FlatList
          data={dateKeys}
          keyExtractor={(date) => date}
          contentContainerStyle={styles.chatListContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: date }) => (
            <View>
              <View style={styles.datePillContainer}>
                <View style={styles.datePill}>
                  <Text style={styles.datePillText}>{date}</Text>
                </View>
              </View>
              {groupedTransactions[date]?.map((txn) => (
                <PaymentBubble key={txn.txnId} txn={txn} />
              ))}
            </View>
          )}
        />
      ) : (
        <View style={styles.chatArea}>
          <View style={styles.datePillContainer}>
            <View style={styles.datePill}>
              <Text style={styles.datePillText}>{displayDate}</Text>
            </View>
          </View>

          <View style={styles.paymentCardContainer}>
            <View style={styles.paymentCard}>
              <View style={styles.watermarkContainer}>
                <View style={styles.watermarkCircleOuter}>
                  <View style={styles.watermarkCircleInner}>
                    <Text style={styles.watermarkTextTop}>SEAL OF TRUST</Text>
                    <Text style={styles.watermarkTextMiddle}>paytm</Text>
                    <Text style={styles.watermarkTextBottom}>WE CARE</Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardContent}>
                <View style={styles.amountRow}>
                  <Text style={styles.currencySymbol}>₹</Text>
                  <Text style={styles.amountText}>{displayAmount}</Text>
                  {displayStatus === "SUCCESS" && (
                    <MaterialIcons
                      name="verified"
                      size={22}
                      color="#00B970"
                      style={styles.greenTickBadge}
                    />
                  )}
                </View>

                <Text style={styles.statusText}>
                  {displayStatus === "SUCCESS" ? "Paid" : "Failed"}
                </Text>

                <Text style={styles.timeText}>
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  })}
                </Text>
              </View>

              <View style={styles.cardBottomStrip} />
            </View>
          </View>
        </View>
      )}

      {/* Bottom Footer Section */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.paySecurelyBtn}
          onPress={handlePaySecurely}
          activeOpacity={0.9}
        >
          <MaterialIcons name="security" size={20} color="#FFFFFF" />
          <Text style={styles.paySecurelyText}>Pay Securely</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F8",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  backBtn: {
    padding: 4,
    marginRight: 4,
  },
  headerProfile: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  headerAvatarText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  headerTextCol: {
    flex: 1,
    justifyContent: "center",
  },
  headerName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2C3F",
    lineHeight: 20,
  },
  headerUpi: {
    fontSize: 12,
    color: "#6E7A8A",
    marginTop: 1,
  },
  moreBtn: {
    padding: 4,
  },
  chatListContent: {
    paddingBottom: 16,
  },
  chatArea: {
    flex: 1,
    paddingHorizontal: 16,
  },
  datePillContainer: {
    alignItems: "center",
    marginVertical: 16,
  },
  datePill: {
    backgroundColor: "#E4E8EC",
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
  },
  datePillText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4E5D6C",
  },
  paymentCardContainer: {
    alignItems: "flex-end",
    width: "100%",
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  paymentCard: {
    width: "62%",
    backgroundColor: "#EBF5FF",
    borderRadius: 18,
    overflow: "hidden",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  watermarkContainer: {
    position: "absolute",
    right: 14,
    top: 14,
    opacity: 0.12,
    transform: [{ rotate: "-15deg" }],
  },
  watermarkCircleOuter: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1,
    borderColor: "#00BAF2",
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  },
  watermarkCircleInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: "#00BAF2",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  watermarkTextTop: {
    fontSize: 4.5,
    fontWeight: "800",
    color: "#00BAF2",
    textAlign: "center",
  },
  watermarkTextMiddle: {
    fontSize: 11,
    fontWeight: "900",
    color: "#00BAF2",
    textAlign: "center",
    marginVertical: -1,
  },
  watermarkTextBottom: {
    fontSize: 4.5,
    fontWeight: "800",
    color: "#00BAF2",
    textAlign: "center",
  },
  cardContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: "600",
    color: "#1F2C3F",
    marginRight: 2,
  },
  amountText: {
    fontSize: 34,
    fontWeight: "700",
    color: "#1F2C3F",
  },
  greenTickBadge: {
    marginLeft: 6,
    alignSelf: "center",
  },
  statusText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1F2C3F",
    marginBottom: 6,
  },
  timeText: {
    fontSize: 10,
    color: "#7E8A97",
    textAlign: "right",
    marginTop: 2,
    marginRight: 2,
  },
  cardBottomStrip: {
    height: 5,
    backgroundColor: "#00BAF2",
  },
  bottomContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 12,
    backgroundColor: "#F5F7F8",
  },
  paySecurelyBtn: {
    backgroundColor: "#002E7E",
    borderRadius: 28,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  paySecurelyText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    marginLeft: 8,
  },
});
