import { Feather, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    Alert,
    Dimensions,
    Image,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// --- Storage & Service Imports ---
import { getBalance } from "../storage/balanceStorage";
import { getTransactions, Transaction } from "../storage/transactionStorage";
import { getUser } from "../storage/userStorage";

// --- API for expo-file-system ---
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const { width } = Dimensions.get("window");

// ==========================================
// ASSET LINKS
// ==========================================
const BANK_LOGO_URL =
  "https://companieslogo.com/img/orig/UNIONBANK.NS-5bba728d.png?t=1720244494";

// NEW MONEY TRANSFER ICON
const MONEY_TRANSFER_ICON_URL =
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTBOGze8wQaodKqwjGf3qHutKWjBofUksiKWQxUJFFJ5A&s=10";

// Paytm Theme Colors
const PAYTM_BLUE = "#00BAF2";
const PAYTM_DARK_BLUE = "#002970";

export default function HistoryScreen() {
  const router = useRouter();

  // --- State Management ---
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<
    Transaction[]
  >([]);
  const [refreshing, setRefreshing] = useState(false);
  const [balance, setBalance] = useState(0);
  const [userName, setUserName] = useState("");
  const [userBank, setUserBank] = useState("");
  const [totalSpent, setTotalSpent] = useState(0);
  const [totalTxns, setTotalTxns] = useState(0);
  const [thisMonthSpend, setThisMonthSpend] = useState(0);

  // UI State for Search & Balance
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [isBalanceVisible, setIsBalanceVisible] = useState(false);

  // --- Professional UPI Modal State ---
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [balanceError, setBalanceError] = useState(false);

  // --- Search & Filter State ---
  const [searchQuery, setSearchQuery] = useState("");
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");

  // --- Load Data (Auto-refresh on focus) ---
  const loadData = useCallback(async () => {
    try {
      const txs = await getTransactions();
      setTransactions(txs);
      setFilteredTransactions(txs);

      const bal = await getBalance();
      setBalance(bal);

      const user = await getUser();
      setUserName(user.name);
      setUserBank(user.defaultBank.bankName);

      const count = txs.length;
      setTotalTxns(count);

      let total = 0;
      let currentMonthTotal = 0;
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      txs.forEach((txn) => {
        total += txn.amount;
        const txnDate = new Date(txn.timestamp || Date.now());
        if (
          txnDate.getMonth() === currentMonth &&
          txnDate.getFullYear() === currentYear
        ) {
          currentMonthTotal += txn.amount;
        }
      });

      setTotalSpent(total);
      setThisMonthSpend(currentMonthTotal);
    } catch (error) {
      console.error("Error loading history data:", error);
    }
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

  const handleSearch = useCallback(
    (query: string) => {
      setSearchQuery(query);
      if (query.trim() === "") {
        setFilteredTransactions(transactions);
        return;
      }
      const lowerQuery = query.toLowerCase();
      const results = transactions.filter((txn) => {
        const safeMerchant = (txn.merchantName || "").toLowerCase();
        const safeUpi = (txn.upiId || "").toLowerCase();
        const safeTxnId = (txn.txnId || "").toLowerCase();

        return (
          safeMerchant.includes(lowerQuery) ||
          safeUpi.includes(lowerQuery) ||
          safeTxnId.includes(lowerQuery)
        );
      });
      setFilteredTransactions(results);
    },
    [transactions],
  );

  const applyFilter = useCallback(
    (filter: string) => {
      setActiveFilter(filter);
      setFilterModalVisible(false);

      let filtered = [...transactions];
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        1,
      );
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

      switch (filter) {
        case "All":
          break;
        case "Successful":
          filtered = filtered.filter((t) => t.status === "SUCCESS");
          break;
        case "Failed":
          filtered = filtered.filter((t) => t.status === "FAILED");
          break;
        case "This Month":
          filtered = filtered.filter(
            (t) => new Date(t.timestamp || Date.now()) >= startOfMonth,
          );
          break;
        case "Last Month":
          filtered = filtered.filter((t) => {
            const d = new Date(t.timestamp || Date.now());
            return d >= startOfLastMonth && d <= endOfLastMonth;
          });
          break;
      }
      setFilteredTransactions(filtered);
    },
    [transactions],
  );

  // --- Professional UPI PIN Logic ---
  const handleCheckBalanceClick = () => {
    if (isBalanceVisible) {
      setIsBalanceVisible(false);
      return;
    }
    setPinModalVisible(true);
    setPinInput("");
    setBalanceError(false);
  };

  const handleKeyPress = (val: string) => {
    if (val === "back") {
      setPinInput((prev) => prev.slice(0, -1));
    } else if (val === "submit") {
      verifyPinAndShowBalance();
    } else {
      if (pinInput.length < 6) {
        setPinInput((prev) => prev + val);
      }
    }
  };

  const verifyPinAndShowBalance = () => {
    if (pinInput.length < 6) return;
    const CORRECT_PIN = "668466";
    if (pinInput === CORRECT_PIN) {
      setIsBalanceVisible(true);
      setPinModalVisible(false);
      setBalanceError(false);
      setPinInput("");
    } else {
      setBalanceError(true);
      setPinInput("");
    }
  };

  // --- Export CSV Logic ---
  const handleDownload = async () => {
    try {
      if (transactions.length === 0) {
        Alert.alert("No Data", "No transactions to download.");
        return;
      }

      let csv = "Transaction ID,Merchant,UPI ID,Amount,Status,Date\n";

      transactions.forEach((txn) => {
        csv += `${txn.txnId},${txn.merchantName},${txn.upiId},${txn.amount},${txn.status},${txn.date}\n`;
      });

      const fileUri = FileSystem.documentDirectory + "transactions.csv";
      await FileSystem.writeAsStringAsync(fileUri, csv);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "text/csv",
          dialogTitle: "Export Transactions",
        });
      } else {
        Alert.alert(
          "Sharing not available",
          "Your device does not support sharing.",
        );
      }
    } catch (error) {
      console.error("Download error:", error);
      Alert.alert("Error", "Could not download transactions.");
    }
  };

  const groupedTransactions = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};

    filteredTransactions.forEach((txn) => {
      let dateObj = new Date();
      if (txn.timestamp) {
        dateObj = new Date(txn.timestamp);
      } else if (txn.date) {
        const parsed = new Date(txn.date);
        if (!isNaN(parsed.getTime())) {
          dateObj = parsed;
        }
      }

      const monthYear = dateObj.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
      });

      if (!groups[monthYear]) {
        groups[monthYear] = [];
      }
      groups[monthYear].push(txn);
    });
    return groups;
  }, [filteredTransactions]);

  const monthKeys = Object.keys(groupedTransactions);

  // --- UI Renderers ---

  const renderMonthGroup = ({ item: month }: { item: string }) => {
    const txs = groupedTransactions[month];
    if (!txs || txs.length === 0) return null;

    const totalSpentForMonth = txs.reduce(
      (sum, t) => sum + (t.status === "SUCCESS" ? t.amount : 0),
      0,
    );

    return (
      <View key={month} style={styles.monthGroupContainer}>
        {/* Monthly Header */}
        <View style={styles.monthHeaderContainer}>
          <Text style={styles.monthLabel}>{month}</Text>
          <TouchableOpacity style={styles.monthTotalContainer}>
            <View style={styles.monthTotalTextWrap}>
              <Text style={styles.totalLabel}>Total Spent</Text>
              <Text style={styles.totalAmount}>
                ₹{totalSpentForMonth.toLocaleString("en-IN")}
              </Text>
            </View>
            <View style={styles.monthChevronBtn}>
              <MaterialIcons name="chevron-right" size={16} color="#00BAF2" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Transaction Cards */}
        {txs.map((item, index) => {
          const isFailed = item.status === "FAILED";
          const isCredit =
            item.amount > 0 &&
            item.merchantName?.toLowerCase().includes("received");

          const isBansal = item.merchantName?.toLowerCase().includes("bansal");
          const initials =
            item.merchantName
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .substring(0, 2)
              .toUpperCase() || "U";

          return (
            <TouchableOpacity
              key={item.txnId + index}
              style={styles.transactionCard}
              onPress={() =>
                router.push({
                  pathname: "/receipt",
                  params: {
                    txnId: item.txnId,
                    merchantName: item.merchantName,
                    upiId: item.upiId,
                    amount: item.amount.toString(),
                    bank: item.bank,
                    payer: item.payer,
                    status: item.status,
                    remainingBalance: item.remainingBalance.toString(),
                    date: item.date,
                  },
                })
              }
            >
              <View style={styles.txnRow}>
                {/* Left Side */}
                <View style={styles.txnLeft}>
                  {/* COLORFUL AVATAR CIRCLE */}
                  <View
                    style={[
                      styles.avatarCircle,
                      isBansal
                        ? { backgroundColor: "#FEF6D6" }
                        : { backgroundColor: "#D2F1E4" },
                    ]}
                  >
                    {isBansal ? (
                      <View style={styles.garmentIconContainer}>
                        <MaterialIcons
                          name="checkroom"
                          size={24}
                          color="#0C2A70"
                        />
                      </View>
                    ) : (
                      <Text style={[styles.avatarText, { color: "#2BB19B" }]}>
                        {initials}
                      </Text>
                    )}
                  </View>

                  {/* Text Details */}
                  <View style={styles.txnDetails}>
                    <Text style={styles.txnMerchant}>{item.merchantName}</Text>
                    <Text style={styles.txnSub}>
                      {item.date || "Sent on 03 Jul, 09:03 PM"}
                    </Text>

                    {/* Badge Pill */}
                    <View style={styles.txnBadge}>
                      {isFailed ? (
                        <View style={[styles.badgePill, styles.badgeFailed]}>
                          <MaterialIcons
                            name="cancel"
                            size={12}
                            color="#D32F2F"
                          />
                          <Text style={styles.txnBadgeTextFailed}> Failed</Text>
                        </View>
                      ) : isCredit ? (
                        <View style={[styles.badgePill, styles.badgeSuccess]}>
                          <MaterialIcons
                            name="account-balance-wallet"
                            size={12}
                            color="#14AE5C"
                          />
                          <Text style={styles.txnBadgeTextSuccess}>
                            Money Received
                          </Text>
                        </View>
                      ) : (
                        <View style={[styles.badgePill, styles.badgeTransfer]}>
                          <Image
                            source={{ uri: MONEY_TRANSFER_ICON_URL }}
                            style={{
                              width: 12,
                              height: 12,
                              resizeMode: "contain",
                              marginRight: 4,
                            }}
                          />
                          <Text style={styles.txnBadgeText}>
                            Money Transfer
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                {/* Right Side */}
                <View style={styles.txnRight}>
                  {isFailed ? (
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.txnAmount,
                          styles.txnAmountStrikethrough,
                        ]}
                      >
                        ₹{Math.abs(item.amount)}
                      </Text>
                      <Text style={styles.failedStatusText}>Failed !</Text>
                    </View>
                  ) : (
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={[
                          styles.txnAmount,
                          isCredit && styles.txnAmountCredit,
                        ]}
                      >
                        {isCredit
                          ? `+ ₹${Math.abs(item.amount)}`
                          : `- ₹${Math.abs(item.amount)}`}
                      </Text>
                      <View style={styles.txnFromRow}>
                        <Text style={styles.fromLabel}>
                          {isCredit ? "In " : "From "}
                        </Text>
                        <Image
                          source={{ uri: BANK_LOGO_URL }}
                          style={styles.fromBankLogo}
                        />
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* --- TOP HEADER --- */}
      <View style={styles.headerContainer}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#111" />
        </TouchableOpacity>
      </View>

      <Text style={styles.headerTitle}>Balance & History</Text>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* --- ACCOUNTS SECTION --- */}
        <Text style={styles.sectionTitle}>Accounts</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carouselContainer}
          style={styles.carousel}
        >
          {/* Card 1: Standard Bank (White) */}
          <View style={styles.accountCardWhite}>
            <View style={styles.accountCardContent}>
              <View style={styles.bankHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankNameText} numberOfLines={1}>
                    Union BOI
                  </Text>
                  <Text style={styles.bankSubText}>A/c No: 3048</Text>
                </View>
                <Image
                  source={{ uri: BANK_LOGO_URL }}
                  style={styles.bankLogoRight}
                />
              </View>

              {isBalanceVisible ? (
                <TouchableOpacity
                  style={styles.balanceDisplayContainer}
                  onPress={handleCheckBalanceClick}
                >
                  <Text style={styles.balanceAmountText}>
                    ₹{balance.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.checkBalanceBtn}
                  onPress={handleCheckBalanceClick}
                >
                  <Text style={styles.checkBalanceBtnText}>Check Balance</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Card 2: UPI Lite (White) */}
          <View style={styles.accountCardWhite}>
            <View style={styles.accountCardContent}>
              <View style={styles.bankHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankNameText}>UPI Lite</Text>
                </View>
                <View style={styles.upiLiteIconBox}>
                  <MaterialIcons name="flash-on" size={16} color="#FFB300" />
                </View>
              </View>
              <TouchableOpacity
                style={styles.checkBalanceBtn}
                onPress={() => router.push("/upi-lite-activate")}
              >
                <Text style={styles.checkBalanceBtnText}>Activate</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Card 3: Add Paytm Postpaid */}
          <TouchableOpacity style={styles.accountCardDottedBlue}>
            <LinearGradient
              colors={["#FFFFFF", "#EAF6FC"]}
              style={styles.gradientCardInner}
            >
              <View style={styles.dottedCardBadgeRow}>
                <View style={styles.blueCircleBadge}>
                  <MaterialIcons name="add" size={12} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.dottedCardTextContainer}>
                <Text style={styles.gradientCardText}>Add</Text>
                <Text style={styles.gradientCardText}>Paytm Postpaid</Text>
              </View>
              <View style={styles.gradientCardBottomIcon}>
                <View style={styles.mockPostpaidCard}>
                  <Text style={styles.mockPostpaidText}>₹</Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Card 4: Setup Pocket Money */}
          <TouchableOpacity
            style={styles.accountCardDottedBlue}
            onPress={() => router.push("/add-money")}
          >
            <LinearGradient
              colors={["#FFFFFF", "#EAF6FC"]}
              style={styles.gradientCardInner}
            >
              <View style={styles.dottedCardBadgeRow}>
                <View style={styles.blueCircleBadge}>
                  <MaterialIcons name="add" size={12} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.dottedCardTextContainer}>
                <Text style={styles.gradientCardText}>Setup Pocket</Text>
                <Text style={styles.gradientCardText}>Money</Text>
              </View>
              <View style={styles.gradientCardBottomIcon}>
                <View style={styles.mockPocketContainer}>
                  <MaterialIcons
                    name="account-balance-wallet"
                    size={10}
                    color="#00BAF2"
                  />
                  <Text style={styles.mockPocketText}>paytm</Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Card 5: Add Bank Account */}
          <TouchableOpacity
            style={styles.accountCardDottedBlue}
            onPress={() => router.push("/manage-banks")}
          >
            <LinearGradient
              colors={["#FFFFFF", "#EAF6FC"]}
              style={styles.gradientCardInner}
            >
              <View style={styles.dottedCardBadgeRow}>
                <View style={styles.blueCircleBadge}>
                  <MaterialIcons name="add" size={12} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.dottedCardTextContainer}>
                <Text style={styles.gradientCardText}>Add Bank</Text>
                <Text style={styles.gradientCardText}>Account</Text>
              </View>
              <View style={styles.gradientCardBottomIcon}>
                <View style={styles.mockBankRow}>
                  <MaterialIcons name="storefront" size={10} color="#002970" />
                  <MaterialIcons name="qr-code-2" size={10} color="#14AE5C" />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>

        {/* --- PORTFOLIO SECTION --- */}
        <Text style={styles.sectionTitle}>Portfolio</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.portfolioContainer}
          style={styles.portfolioCarousel}
        >
          <TouchableOpacity style={styles.portfolioCard}>
            <View style={styles.portfolioIconBox}>
              <Text style={{ fontSize: 16 }}>💰</Text>
            </View>
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Text style={styles.portfolioTitle}>Save in Gold</Text>
              <Text style={styles.portfolioSub}>Upto 3% Off</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.portfolioCard}>
            <View style={styles.portfolioIconBox}>
              <Text style={{ fontSize: 16 }}>🪙</Text>
            </View>
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Text style={styles.portfolioTitle}>Gold SIP</Text>
              <Text style={styles.portfolioSub}>2,502</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>

        {/* --- PAYMENT HISTORY HEADER --- */}
        <View style={styles.historyHeader}>
          <Text style={styles.paymentHistoryTitle}>Payment History</Text>
          <View style={styles.historyIcons}>
            <TouchableOpacity
              onPress={() => setIsSearchVisible(!isSearchVisible)}
              style={styles.headerIconButton}
            >
              <MaterialIcons name="search" size={24} color="#111" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setFilterModalVisible(true)}
              style={styles.headerIconButton}
            >
              <MaterialIcons name="tune" size={24} color="#111" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDownload}
              style={styles.headerIconButton}
            >
              <MaterialIcons name="file-download" size={24} color="#111" />
            </TouchableOpacity>
          </View>
        </View>

        {/* --- FIXED SEARCH BAR --- */}
        {isSearchVisible && (
          <View style={styles.searchContainer}>
            <MaterialIcons
              name="search"
              size={20}
              color="#666"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Merchant, UPI ID, TXN ID"
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={handleSearch}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => handleSearch("")}>
                <MaterialIcons name="close" size={20} color="#666" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* --- MONTHLY GROUPS --- */}
        {monthKeys.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No Transactions Yet</Text>
            <Text style={styles.emptySub}>
              Scan a QR and make your first payment.
            </Text>
          </View>
        ) : (
          monthKeys.map((month) => renderMonthGroup({ item: month }))
        )}

        {/* Brand Bottom Footer Center Pinned */}
        <View style={styles.brandFooter}>
          <Text style={styles.brandFooterText}>paytm</Text>
          <Text style={styles.brandFooterDivider}>|</Text>
          <Text style={styles.brandFooterSub}>Powered by UPI</Text>
        </View>
      </ScrollView>

      {/* --- PROFESSIONAL UPI PIN MODAL --- */}
      <Modal
        visible={pinModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPinModalVisible(false)}
      >
        <View style={styles.upiModalContainer}>
          <View style={styles.upiPinScreen}>
            <View style={styles.upiHeaderSection}>
              <View style={styles.upiBankHeader}>
                <Text style={styles.upiBankName}>Union Bank of India</Text>
                <Text style={styles.upiAccountInfo}>Savings Account</Text>
              </View>
              <Image
                source={{ uri: BANK_LOGO_URL }}
                style={styles.upiSbiLogo}
              />
            </View>

            <View style={styles.upiBodySection}>
              <Text style={styles.upiPinTitle}>ENTER 6-DIGIT UPI PIN</Text>

              <View style={styles.upiDotsContainer}>
                {[1, 2, 3, 4, 5, 6].map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.upiDot,
                      pinInput.length > i && styles.upiDotFilled,
                    ]}
                  />
                ))}
              </View>

              {balanceError && (
                <Text style={styles.upiErrorText}>
                  Incorrect UPI PIN. Please try again.
                </Text>
              )}
            </View>

            {/* Custom Numpad */}
            <View style={styles.upiNumpadSection}>
              <View style={styles.upiNumpadRow}>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("1")}
                >
                  <Text style={styles.upiNumText}>1</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("2")}
                >
                  <Text style={styles.upiNumText}>2</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("3")}
                >
                  <Text style={styles.upiNumText}>3</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.upiNumpadRow}>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("4")}
                >
                  <Text style={styles.upiNumText}>4</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("5")}
                >
                  <Text style={styles.upiNumText}>5</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("6")}
                >
                  <Text style={styles.upiNumText}>6</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.upiNumpadRow}>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("7")}
                >
                  <Text style={styles.upiNumText}>7</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("8")}
                >
                  <Text style={styles.upiNumText}>8</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("9")}
                >
                  <Text style={styles.upiNumText}>9</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.upiNumpadRow}>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("back")}
                >
                  <Feather name="delete" size={24} color="#111" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.upiNumKey}
                  onPress={() => handleKeyPress("0")}
                >
                  <Text style={styles.upiNumText}>0</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.upiNumKey, styles.upiSubmitKey]}
                  onPress={() => handleKeyPress("submit")}
                >
                  <MaterialIcons name="check" size={28} color="#FFF" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* --- FILTER MODAL --- */}
      <Modal
        visible={filterModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.filterModalOverlay}>
          <View style={styles.filterModalContainer}>
            <Text style={styles.modalTitle}>Filter Transactions</Text>
            <View style={styles.filterOptionsContainer}>
              {["All", "Successful", "Failed", "This Month", "Last Month"].map(
                (filter) => (
                  <TouchableOpacity
                    key={filter}
                    style={[
                      styles.filterOption,
                      activeFilter === filter && styles.filterOptionActive,
                    ]}
                    onPress={() => applyFilter(filter)}
                  >
                    <Text
                      style={[
                        styles.filterOptionText,
                        activeFilter === filter &&
                          styles.filterOptionTextActive,
                      ]}
                    >
                      {filter}
                    </Text>
                  </TouchableOpacity>
                ),
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "700",
    color: "#1E2022",
    paddingHorizontal: 20,
    marginTop: 6,
    letterSpacing: -0.5,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E2022",
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 14,
  },
  carousel: {
    paddingLeft: 20,
  },
  carouselContainer: {
    paddingRight: 40,
    gap: 12,
  },

  /* --- RESIZED WHITE CARDS --- */
  accountCardWhite: {
    width: 132,
    height: 104,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: "#EEF2F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    justifyContent: "space-between",
  },
  accountCardContent: {
    flex: 1,
    justifyContent: "space-between",
  },
  bankHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  bankNameText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E2022",
    lineHeight: 18,
  },
  bankSubText: {
    fontSize: 11,
    color: "#78828A",
    marginTop: 1,
    fontWeight: "500",
  },
  bankLogoRight: {
    width: 16,
    height: 16,
    resizeMode: "contain",
  },
  upiLiteIconBox: {
    justifyContent: "center",
    alignItems: "center",
  },
  checkBalanceBtn: {
    backgroundColor: "#EFF4F8",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  checkBalanceBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1E2022",
  },
  balanceDisplayContainer: {
    backgroundColor: "#EFF4F8",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  balanceAmountText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#000",
  },

  /* --- RESIZED DOTTED BLUE CARDS --- */
  accountCardDottedBlue: {
    width: 132,
    height: 104,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#A3D5F7",
    overflow: "hidden",
  },
  gradientCardInner: {
    flex: 1,
    padding: 10,
    justifyContent: "space-between",
  },
  dottedCardBadgeRow: {
    alignItems: "flex-end",
  },
  blueCircleBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#00BAF2",
    justifyContent: "center",
    alignItems: "center",
  },
  dottedCardTextContainer: {
    marginTop: -4,
  },
  gradientCardText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E2022",
    lineHeight: 16,
  },
  gradientCardBottomIcon: {
    alignItems: "flex-end",
  },
  mockPostpaidCard: {
    width: 32,
    height: 20,
    backgroundColor: "#002970",
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  mockPostpaidText: {
    color: "#FFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  mockPocketContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  mockPocketText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#00BAF2",
  },
  mockBankRow: {
    flexDirection: "row",
    gap: 4,
  },

  /* --- RESIZED PORTFOLIO CARDS --- */
  portfolioCarousel: {
    paddingLeft: 20,
  },
  portfolioContainer: {
    paddingRight: 40,
    gap: 12,
  },
  portfolioCard: {
    width: 180,
    height: 64,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EEF2F6",
    gap: 12,
  },
  portfolioIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F7F9FC",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  portfolioTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E2022",
  },
  portfolioSub: {
    fontSize: 12,
    color: "#78828A",
    fontWeight: "500",
    marginTop: 1,
  },

  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 32,
    marginBottom: 16,
  },
  paymentHistoryTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E2022",
  },
  historyIcons: {
    flexDirection: "row",
    gap: 16,
  },
  headerIconButton: {
    padding: 2,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F6F9",
    borderRadius: 12,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1E2022",
    fontWeight: "500",
  },
  monthGroupContainer: {
    marginBottom: 4,
  },
  monthHeaderContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#EBF5FA",
    paddingHorizontal: 20,
    paddingVertical: 8,
    width: "100%",
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E2022",
  },
  monthTotalContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthTotalTextWrap: {
    alignItems: "flex-end",
  },
  totalLabel: {
    fontSize: 11,
    color: "#78828A",
    fontWeight: "500",
  },
  totalAmount: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E2022",
  },
  monthChevronBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#D9EFFC",
    justifyContent: "center",
    alignItems: "center",
  },
  transactionCard: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F4F6F9",
  },
  txnRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  txnLeft: {
    flexDirection: "row",
    flex: 1,
    gap: 14,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  garmentIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEF1C9",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "700",
  },
  txnDetails: {
    flex: 1,
    justifyContent: "center",
  },
  txnMerchant: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E2022",
    lineHeight: 20,
  },
  txnSub: {
    fontSize: 12,
    color: "#78828A",
    marginTop: 2,
    fontWeight: "500",
  },
  txnBadge: {
    flexDirection: "row",
    marginTop: 6,
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeTransfer: {
    backgroundColor: "#E6F7ED",
  },
  badgeSuccess: {
    backgroundColor: "#E6F7ED",
  },
  badgeFailed: {
    backgroundColor: "#FCE8E6",
  },
  txnBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#14AE5C",
  },
  txnBadgeTextSuccess: {
    fontSize: 11,
    fontWeight: "600",
    color: "#14AE5C",
    marginLeft: 4,
  },
  txnBadgeTextFailed: {
    fontSize: 11,
    fontWeight: "600",
    color: "#D32F2F",
  },
  txnRight: {
    alignItems: "flex-end",
    justifyContent: "flex-start",
    paddingTop: 2,
  },
  txnAmount: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E2022",
  },
  txnAmountCredit: {
    color: "#14AE5C",
  },
  txnAmountStrikethrough: {
    textDecorationLine: "line-through",
    color: "#78828A",
  },
  failedStatusText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D32F2F",
    marginTop: 2,
  },
  txnFromRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  fromLabel: {
    fontSize: 12,
    color: "#78828A",
    fontWeight: "500",
  },
  fromBankLogo: {
    width: 14,
    height: 14,
    resizeMode: "contain",
    marginLeft: 4,
  },
  brandFooter: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 32,
    gap: 6,
  },
  brandFooterText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#002970",
  },
  brandFooterDivider: {
    fontSize: 14,
    color: "#B0B8BF",
  },
  brandFooterSub: {
    fontSize: 11,
    fontWeight: "600",
    color: "#78828A",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E2022",
  },
  emptySub: {
    fontSize: 13,
    color: "#78828A",
    textAlign: "center",
    marginTop: 4,
  },
  upiModalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  upiPinScreen: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 20,
  },
  upiHeaderSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  upiBankHeader: {
    flex: 1,
  },
  upiBankName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111",
  },
  upiAccountInfo: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  upiSbiLogo: {
    width: 30,
    height: 30,
    resizeMode: "contain",
  },
  upiBodySection: {
    alignItems: "center",
    paddingVertical: 30,
  },
  upiPinTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#444",
    letterSpacing: 0.5,
  },
  upiDotsContainer: {
    flexDirection: "row",
    gap: 16,
    marginTop: 20,
  },
  upiDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "#CCC",
    backgroundColor: "transparent",
  },
  upiDotFilled: {
    backgroundColor: "#111",
    borderColor: "#111",
  },
  upiErrorText: {
    color: "#D32F2F",
    fontSize: 13,
    marginTop: 16,
    fontWeight: "500",
  },
  upiNumpadSection: {
    paddingHorizontal: 10,
  },
  upiNumpadRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4,
  },
  upiNumKey: {
    flex: 1,
    height: 54,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: "#F5F7FA",
  },
  upiNumText: {
    fontSize: 22,
    fontWeight: "600",
    color: "#111",
  },
  upiSubmitKey: {
    backgroundColor: "#00BAF2",
  },
  filterModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  filterModalContainer: {
    width: width * 0.8,
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111",
    marginBottom: 16,
  },
  filterOptionsContainer: {
    gap: 10,
  },
  filterOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#F5F7FA",
  },
  filterOptionActive: {
    backgroundColor: "#E6F7ED",
  },
  filterOptionText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#444",
  },
  filterOptionTextActive: {
    color: "#00BAF2",
    fontWeight: "700",
  },
});
