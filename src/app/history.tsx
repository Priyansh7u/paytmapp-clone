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

// NEW MONEY TRANSFER ICON (PNG provided by you)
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
        {/* Monthly Header - PERFECT ALIGNMENT */}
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
              <MaterialIcons name="chevron-right" size={18} color="#00BAF2" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Transaction Cards (Pixel Perfect Matched) */}
        {txs.map((item, index) => {
          const isFailed = item.status === "FAILED";
          const isCredit =
            item.amount > 0 &&
            item.merchantName?.toLowerCase().includes("received");

          // NEW AVATAR LOGIC: Colorful & Professional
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
                        ? { backgroundColor: "#FFF7D4" } // Yellow for Business
                        : { backgroundColor: "#E3EAFD" }, // Soft Blue/Purple Gradient feel for Users
                    ]}
                  >
                    {isBansal ? (
                      <Text style={{ fontSize: 22, lineHeight: 24 }}>🛍️</Text>
                    ) : (
                      <Text style={[styles.avatarText, { color: "#1E2022" }]}>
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

                    {/* Badge Pill - using YOUR provided PNG */}
                    <View style={styles.txnBadge}>
                      {isFailed ? (
                        <View style={[styles.badgePill, styles.badgeFailed]}>
                          <MaterialIcons
                            name="cancel"
                            size={14}
                            color="#D32F2F"
                          />
                          <Text style={styles.txnBadgeTextFailed}> Failed</Text>
                        </View>
                      ) : isCredit ? (
                        <View style={[styles.badgePill, styles.badgeSuccess]}>
                          <MaterialIcons
                            name="account-balance-wallet"
                            size={14}
                            color="#14AE5C"
                          />
                          <Text style={styles.txnBadgeTextSuccess}>
                            {" "}
                            Money Received
                          </Text>
                        </View>
                      ) : (
                        <View style={[styles.badgePill, styles.badgeTransfer]}>
                          <Image
                            source={{ uri: MONEY_TRANSFER_ICON_URL }}
                            style={{
                              width: 14,
                              height: 14,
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

                {/* Right Side (PERFECT BALANCE ALIGNMENT) */}
                <View style={styles.txnRight}>
                  {isFailed ? (
                    <>
                      <Text
                        style={[
                          styles.txnAmount,
                          styles.txnAmountStrikethrough,
                        ]}
                      >
                        ₹{Math.abs(item.amount)}
                      </Text>
                      <Text style={styles.failedStatusText}>Failed !</Text>
                    </>
                  ) : (
                    <>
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
                    </>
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
          <MaterialIcons name="arrow-back" size={26} color="#111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Balance & History</Text>
      </View>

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
                  <MaterialIcons name="flash-on" size={16} color="#FFF" />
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

          {/* Card 3: Add Paytm Postpaid (Light Blue Gradient with Dotted Border) */}
          <TouchableOpacity style={styles.accountCardDottedBlue}>
            <LinearGradient
              colors={["#FFFFFF", "#EAF6FC"]}
              style={styles.gradientCardInner}
            >
              <View style={styles.dottedCardBadgeRow}>
                <View style={styles.blueCircleBadge}>
                  <MaterialIcons name="add" size={18} color="#FFFFFF" />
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

          {/* Card 4: Setup Pocket Money (Light Blue Gradient with Dotted Border) */}
          <TouchableOpacity
            style={styles.accountCardDottedBlue}
            onPress={() => router.push("/add-money")} // ✅ ADD MONEY
          >
            <LinearGradient
              colors={["#FFFFFF", "#EAF6FC"]}
              style={styles.gradientCardInner}
            >
              <View style={styles.dottedCardBadgeRow}>
                <View style={styles.blueCircleBadge}>
                  <MaterialIcons name="add" size={18} color="#FFFFFF" />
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
                    size={16}
                    color="#00BAF2"
                  />
                  <Text style={styles.mockPocketText}>paytm</Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          {/* Card 5: Add Bank Account (Light Blue Gradient with Dotted Border) */}
          <TouchableOpacity
            style={styles.accountCardDottedBlue}
            onPress={() => router.push("/manage-banks")} // ✅ MANAGE BANKS
          >
            <LinearGradient
              colors={["#FFFFFF", "#EAF6FC"]}
              style={styles.gradientCardInner}
            >
              <View style={styles.dottedCardBadgeRow}>
                <View style={styles.blueCircleBadge}>
                  <MaterialIcons name="add" size={18} color="#FFFFFF" />
                </View>
              </View>
              <View style={styles.dottedCardTextContainer}>
                <Text style={styles.gradientCardText}>Add Bank</Text>
                <Text style={styles.gradientCardText}>Account</Text>
              </View>
              <View style={styles.gradientCardBottomIcon}>
                <View style={styles.mockBankRow}>
                  <MaterialIcons name="storefront" size={16} color="#002970" />
                  <MaterialIcons name="qr-code-2" size={16} color="#14AE5C" />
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
              <Image
                source={{
                  uri: "https://assetscdn1.paytm.com/images/catalog/view_item/852473/36897106278224582.png",
                }}
                style={{ width: 28, height: 28, resizeMode: "contain" }}
              />
            </View>
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Text style={styles.portfolioTitle}>Save in Gold</Text>
              <Text style={styles.portfolioSub}>Upto 3% Off</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.portfolioCard}>
            <View style={styles.portfolioIconBox}>
              <Image
                source={{
                  uri: "https://assetscdn1.paytm.com/images/catalog/view_item/852473/36897106278224582.png",
                }}
                style={{ width: 28, height: 28, resizeMode: "contain" }}
              />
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
              <MaterialIcons name="search" size={26} color="#111" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setFilterModalVisible(true)}
              style={styles.headerIconButton}
            >
              <MaterialIcons name="tune" size={26} color="#111" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDownload}
              style={styles.headerIconButton}
            >
              <MaterialIcons name="file-download" size={26} color="#111" />
            </TouchableOpacity>
          </View>
        </View>

        {/* --- FIXED SEARCH BAR --- */}
        {isSearchVisible && (
          <View style={styles.searchContainer}>
            <MaterialIcons
              name="search"
              size={24}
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
                <MaterialIcons name="close" size={24} color="#666" />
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
                  <Feather name="delete" size={28} color="#111" />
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
                  <MaterialIcons name="check" size={32} color="#FFF" />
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
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setFilterModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ==========================================
// PERFECT PAYTM TEMPLATE STYLES
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6F8",
  },

  // --- HEADER ---
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
  },
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1E2022",
    letterSpacing: -0.5,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // --- SECTIONS ---
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E2022",
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 14,
  },

  // --- ACCOUNTS CAROUSEL ---
  carousel: {
    marginBottom: 20,
  },
  carouselContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  accountCardWhite: {
    width: 160,
    height: 130,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#ECEEF0",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  accountCardContent: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: 16,
    paddingBottom: 16,
  },
  bankHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 16,
  },
  bankLogoRight: {
    width: 22,
    height: 22,
    resizeMode: "contain",
    marginTop: 2,
  },
  bankNameText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E2022",
    lineHeight: 20,
  },
  bankSubText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7E8A97",
    marginTop: 2,
  },
  checkBalanceBtn: {
    backgroundColor: "#F2F5F8",
    paddingVertical: 10,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
  },
  checkBalanceBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E2022",
  },
  balanceDisplayContainer: {
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 16,
  },
  balanceAmountText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E2022",
  },
  upiLiteIconBox: {
    backgroundColor: "#FFBF00",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },

  // --- DOTTED GRADIENT CARDS ---
  accountCardDottedBlue: {
    width: 140,
    height: 130,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#D2E3ED",
    borderStyle: "dashed",
  },
  gradientCardInner: {
    flex: 1,
    padding: 14,
    justifyContent: "space-between",
  },
  dottedCardBadgeRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  blueCircleBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#00BAF2",
    alignItems: "center",
    justifyContent: "center",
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
    alignSelf: "center",
    marginTop: 6,
  },
  mockPostpaidCard: {
    width: 38,
    height: 24,
    backgroundColor: "#002970",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  mockPostpaidText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "800",
  },
  mockPocketContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
  },
  mockPocketText: {
    fontSize: 12,
    color: "#00BAF2",
    fontWeight: "800",
  },
  mockBankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
  },

  // --- PORTFOLIO CAROUSEL ---
  portfolioCarousel: {
    marginBottom: 20,
  },
  portfolioContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  portfolioCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    paddingRight: 20,
    borderWidth: 1,
    borderColor: "#ECEEF0",
    width: 210,
    height: 64,
  },
  portfolioIconBox: {
    marginRight: 12,
    backgroundColor: "#FFFFFF",
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#ECEEF0",
  },
  portfolioTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E2022",
  },
  portfolioSub: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7E8A97",
    marginTop: 2,
  },

  // --- HISTORY HEADER & SEARCH ---
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  paymentHistoryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E2022",
  },
  historyIcons: {
    flexDirection: "row",
    gap: 20,
  },
  headerIconButton: {
    padding: 6,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: "#EAEAEA",
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: "#1E2022",
    paddingVertical: 8,
  },

  // --- MONTHLY GROUPS & TRANSACTIONS ---
  monthGroupContainer: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  monthHeaderContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F2F5F8",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    marginBottom: 12,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#4E5D6C",
  },
  monthTotalContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  monthTotalTextWrap: {
    alignItems: "flex-end",
    marginRight: 10,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: "#7E8A97",
  },
  totalAmount: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E2022",
    marginTop: -2,
  },
  monthChevronBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  transactionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  txnRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  txnLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  avatarText: {
    fontSize: 17,
    fontWeight: "800",
  },
  txnDetails: {
    flex: 1,
  },
  txnMerchant: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E2022",
  },
  txnSub: {
    fontSize: 13,
    fontWeight: "500",
    color: "#78909C",
    marginTop: 2,
  },
  txnBadge: {
    marginTop: 8,
    flexDirection: "row",
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  badgeTransfer: {
    backgroundColor: "#EEF7F0",
  },
  txnBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#14AE5C",
  },
  badgeFailed: {
    backgroundColor: "#FFEBEE",
  },
  txnBadgeTextFailed: {
    fontSize: 12,
    fontWeight: "600",
    color: "#D32F2F",
  },
  badgeSuccess: {
    backgroundColor: "#EBF9F1",
  },
  txnBadgeTextSuccess: {
    fontSize: 12,
    fontWeight: "600",
    color: "#14AE5C",
  },
  txnRight: {
    alignItems: "flex-end",
  },
  txnAmount: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1E2022",
  },
  txnAmountCredit: {
    color: "#14AE5C",
  },
  txnAmountStrikethrough: {
    textDecorationLine: "line-through",
    color: "#7E8A97",
  },
  failedStatusText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#D32F2F",
    marginTop: 4,
  },
  txnFromRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  fromLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7E8A97",
  },
  fromBankLogo: {
    width: 16,
    height: 16,
    borderRadius: 8,
    resizeMode: "contain",
    marginLeft: 6,
  },

  // --- EMPTY STATE ---
  empty: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E2022",
  },
  emptySub: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7E8A97",
    textAlign: "center",
    marginTop: 8,
  },

  // --- UPI PIN MODAL ---
  upiModalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  upiPinScreen: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: 20,
  },
  upiHeaderSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#EAEAEA",
  },
  upiBankHeader: {
    flex: 1,
  },
  upiBankName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E2022",
  },
  upiAccountInfo: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7E8A97",
    marginTop: 4,
  },
  upiSbiLogo: {
    width: 40,
    height: 40,
    resizeMode: "contain",
  },
  upiBodySection: {
    alignItems: "center",
    paddingVertical: 36,
  },
  upiPinTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#4E5D6C",
    letterSpacing: 1,
  },
  upiDotsContainer: {
    flexDirection: "row",
    gap: 16,
    marginTop: 24,
  },
  upiDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#B0BEC5",
  },
  upiDotFilled: {
    backgroundColor: "#1E2022",
    borderColor: "#1E2022",
  },
  upiErrorText: {
    fontSize: 15,
    color: "#D32F2F",
    fontWeight: "600",
    marginTop: 24,
  },
  upiNumpadSection: {
    paddingHorizontal: 24,
  },
  upiNumpadRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  upiNumKey: {
    flex: 1,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 8,
    borderRadius: 16,
    backgroundColor: "#F5F6F8",
  },
  upiNumText: {
    fontSize: 26,
    fontWeight: "700",
    color: "#1E2022",
  },
  upiSubmitKey: {
    backgroundColor: "#14AE5C",
  },

  // --- FILTER MODAL ---
  filterModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  filterModalContainer: {
    width: width * 0.85,
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1E2022",
    marginBottom: 20,
  },
  filterOptionsContainer: {
    gap: 12,
  },
  filterOption: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: "#F5F6F8",
  },
  filterOptionActive: {
    backgroundColor: "#EDF5FC",
    borderWidth: 1.5,
    borderColor: "#00BAF2",
  },
  filterOptionText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#4E5D6C",
  },
  filterOptionTextActive: {
    color: "#00BAF2",
    fontWeight: "700",
  },
  modalCloseBtn: {
    marginTop: 24,
    alignItems: "center",
    paddingVertical: 14,
  },
  modalCloseText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#00BAF2",
  },
});
