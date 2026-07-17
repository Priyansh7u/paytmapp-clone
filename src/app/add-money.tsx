import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    Dimensions,
    Image,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// --- Existing Storage Imports ---
import { getBalance, setBalance } from "../storage/balanceStorage";
import {
    generateTxnId,
    generateUTR,
    saveTransaction,
} from "../storage/transactionStorage";

// ✅ NEW IMPORT: Notification System
import { saveNotification } from "../storage/notificationStorage";

const { width } = Dimensions.get("window");

// Updated to match the screenshot precisely
const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

// Mock data for UI rendering (matches screenshot exactly)
const PAYMENT_OPTIONS = [
  {
    id: "paytm",
    name: "Paytm Bank – XX 1234",
    subtitle: "Check Balance",
    logoUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Paytm_Logo_%28standalone%29.svg/2560px-Paytm_Logo_%28standalone%29.svg.png",
  },
  {
    id: "sbi",
    name: "State Bank of India – XX 5678",
    subtitle: "UPI",
    logoUrl:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ9Y3SN6OJJHBTsHrHIZgTq8ei2IDlj2Qf5wGjqhHa1XA&s=10", // Generic UPI placeholder
  },
  {
    id: "hdfc",
    name: "HDFC Bank – XX 9012",
    subtitle: "Debit Card",
    logoUrl:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS-UE-qeibjYj2WrpviJbHvJQ1PGMj0--lthIVTt_8-dA&s=10", // Generic Bank placeholder
  },
  {
    id: "icici",
    name: "ICICI Bank – XX 3456",
    subtitle: "Debit Card",
    logoUrl:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7Ws2PS0581jGUsqtD2gttsN91HV-HL0tdRSjt7qtFuw&s=10", // Generic Bank placeholder
  },
];

export default function AddMoneyScreen() {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [displayBalance, setDisplayBalance] = useState("0.00");
  const [selectedPayment, setSelectedPayment] = useState("paytm"); // UI only

  // Fetch actual balance just for UI display
  useEffect(() => {
    const fetchBal = async () => {
      const bal = await getBalance();
      setDisplayBalance(
        bal.toLocaleString("en-IN", { minimumFractionDigits: 2 }),
      );
    };
    fetchBal();
  }, []);

  // --- UNTOUCHED BACKEND LOGIC ---
  const handleAddMoney = async () => {
    const finalAmount = Number(amount);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      Alert.alert(
        "Invalid Amount",
        "Please enter a valid amount greater than zero.",
      );
      return;
    }

    setLoading(true);
    try {
      // 1. Get current balance
      const currentBalance = await getBalance();

      // 2. Update balance using setBalance
      const newBalance = currentBalance + finalAmount;
      await setBalance(newBalance);

      // 3. Generate Transaction Details
      const txnId = generateTxnId();
      const utr = generateUTR();

      // 4. Save as CREDIT transaction
      await saveTransaction({
        txnId,
        merchantName: "Add Money",
        upiId: "priyanshu@paytm",
        amount: finalAmount,
        status: "SUCCESS",
        payer: "Self",
        bank: "Paytm Wallet",
        remainingBalance: newBalance,
        timestamp: Date.now(),
        date: new Date().toLocaleString(),
        utr,
        type: "CREDIT",
        paymentMethod: "UPI",
        accountNumber: "XXXXXX1234",
        note: "Wallet Top-up",
      });

      // ✅ NOTIFICATION TRIGGER
      try {
        await saveNotification({
          title: "Money Added",
          message: `₹${finalAmount} added successfully.`,
          type: "MONEY_ADDED",
        });
      } catch (error) {
        console.error("Failed to save notification", error);
      }

      // 5. Navigate to Success/Receipt
      router.replace({
        pathname: "/success",
        params: {
          txnId,
          merchantName: "Add Money",
          upiId: "Priyanshu@paytm",
          amount: String(finalAmount),
          bank: "Union Bank Of India",
          payer: "Self",
          status: "SUCCESS",
          remainingBalance: String(newBalance),
          date: new Date().toLocaleString(),
        },
      });
    } catch (error) {
      Alert.alert("Error", "Could not add money. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* --- HEADER --- */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerIcon}
        >
          <MaterialIcons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Image
          source={{
            uri: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Paytm_Logo_%28standalone%29.svg/2560px-Paytm_Logo_%28standalone%29.svg.png",
          }}
          style={styles.headerLogo}
          resizeMode="contain"
        />
        <View style={styles.headerIcon} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* --- HERO SECTION --- */}
        <View style={styles.heroSection}>
          <View style={styles.heroTextContainer}>
            <Text style={styles.heroTitle}>Add Money to</Text>
            <View style={styles.heroBalanceRow}>
              <Text style={styles.heroTitleBold}>Paytm Balance </Text>
              <MaterialIcons
                name="keyboard-arrow-down"
                size={24}
                color="#000"
              />
            </View>
            <View style={styles.availableBalanceContainer}>
              <Text style={styles.availableBalanceText}>
                Available Balance:{" "}
              </Text>
              <Text style={styles.availableBalanceAmount}>
                ₹{displayBalance}
              </Text>
              <MaterialIcons
                name="info-outline"
                size={16}
                color="#888"
                style={{ marginLeft: 4 }}
              />
            </View>
          </View>
          <Image
            source={{
              uri: "https://cdn-icons-png.flaticon.com/512/3063/3063822.png",
            }} // Generic Wallet Illustration
            style={styles.heroImage}
            resizeMode="contain"
          />
        </View>

        {/* --- SELECT AMOUNT SECTION --- */}
        <Text style={styles.sectionTitle}>Select an Amount</Text>
        <View style={styles.chipContainer}>
          {QUICK_AMOUNTS.map((val) => (
            <TouchableOpacity
              key={val}
              style={[styles.chip, Number(amount) === val && styles.chipActive]}
              onPress={() => setAmount(String(val))}
            >
              <Text style={styles.chipAmountText}>
                ₹{val.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.chipSubText}>Add Money</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* --- AMOUNT INPUT BOX --- */}
        <View style={styles.amountInputCard}>
          <Text style={styles.currencySymbol}>₹</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            placeholderTextColor="#888"
          />
          <TouchableOpacity>
            <Text style={styles.applyPromoText}>Apply Promo</Text>
          </TouchableOpacity>
        </View>

        {/* --- SELECT PAYMENT OPTION SECTION --- */}
        <Text style={styles.sectionTitle}>Select a Payment Option</Text>
        <View style={styles.paymentCard}>
          {PAYMENT_OPTIONS.map((item, index) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.paymentOptionItem,
                index === PAYMENT_OPTIONS.length - 1 && {
                  borderBottomWidth: 0,
                },
              ]}
              onPress={() => setSelectedPayment(item.id)}
            >
              <Image
                source={{ uri: item.logoUrl }}
                style={styles.bankLogo}
                resizeMode="contain"
              />
              <View style={styles.paymentTextContainer}>
                <Text style={styles.bankName}>{item.name}</Text>
                <Text style={styles.bankSubtitle}>{item.subtitle}</Text>
              </View>
              <MaterialIcons
                name={
                  selectedPayment === item.id
                    ? "radio-button-checked"
                    : "radio-button-unchecked"
                }
                size={24}
                color={selectedPayment === item.id ? "#00A9FF" : "#CCC"}
              />
            </TouchableOpacity>
          ))}

          {/* Add New Card Row */}
          <View style={[styles.paymentOptionItem, { borderBottomWidth: 0 }]}>
            <View style={styles.newCardIconBox}>
              <MaterialIcons name="credit-card" size={20} color="#00A9FF" />
            </View>
            <Text style={styles.newCardText}>Add New Debit / Credit Card</Text>
            <MaterialIcons name="chevron-right" size={24} color="#000" />
          </View>
        </View>
      </ScrollView>

      {/* --- BOTTOM STICKY FOOTER --- */}
      <View style={styles.footer}>
        <View style={styles.secureBadgeRow}>
          <MaterialIcons name="verified-user" size={16} color="#00A9FF" />
          <Text style={styles.secureBadgeText}>
            100% Secure Payments Powered by{" "}
            <Text style={{ color: "#00A9FF" }}>Paytm</Text>
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.addBtn, loading && styles.addBtnDisabled]}
          onPress={handleAddMoney}
          disabled={loading}
        >
          <MaterialIcons
            name="gpp-good"
            size={20}
            color="#FFF"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.addBtnText}>
            {loading ? "Adding Funds..." : "Add Money Securely"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  headerIcon: {
    width: 32,
  },
  headerLogo: {
    width: 80,
    height: 24,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  heroSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 32,
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    color: "#000",
    marginBottom: 2,
  },
  heroBalanceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  heroTitleBold: {
    fontSize: 22,
    fontWeight: "800",
    color: "#000",
  },
  availableBalanceContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  availableBalanceText: {
    fontSize: 13,
    color: "#666",
  },
  availableBalanceAmount: {
    fontSize: 13,
    color: "#00A9FF",
    fontWeight: "600",
  },
  heroImage: {
    width: 80,
    height: 80,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  chipContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  chip: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    backgroundColor: "#FFFFFF",
  },
  chipActive: {
    borderColor: "#00A9FF",
    backgroundColor: "#F0F9FF",
  },
  chipAmountText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#00A9FF",
    marginBottom: 2,
  },
  chipSubText: {
    fontSize: 11,
    color: "#888",
  },
  amountInputCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    height: 70,
    borderWidth: 1,
    borderColor: "#B3E5FC", // Light blue matching screenshot
    marginBottom: 32,
  },
  currencySymbol: {
    fontSize: 32,
    color: "#000",
    fontWeight: "600",
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    fontSize: 32,
    color: "#000",
    fontWeight: "600",
    paddingVertical: 0,
  },
  applyPromoText: {
    fontSize: 14,
    color: "#00A9FF",
    fontWeight: "600",
  },
  paymentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    overflow: "hidden",
  },
  paymentOptionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EAEAEA",
  },
  bankLogo: {
    width: 36,
    height: 36,
    marginRight: 12,
  },
  paymentTextContainer: {
    flex: 1,
  },
  bankName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  bankSubtitle: {
    fontSize: 12,
    color: "#00A9FF",
  },
  newCardIconBox: {
    width: 36,
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#00A9FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  newCardText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  secureBadgeRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  secureBadgeText: {
    fontSize: 12,
    color: "#888",
    marginLeft: 6,
  },
  addBtn: {
    flexDirection: "row",
    backgroundColor: "#00A9FF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnDisabled: {
    opacity: 0.7,
  },
  addBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
