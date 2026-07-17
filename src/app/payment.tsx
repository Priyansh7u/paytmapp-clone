import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    Alert,
    Image,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// --- CONNECTING YOUR MERCHANT SERVICE ---
import { getMerchantInfo } from "../services/merchantService";

// --- ONLY UNION BANK OF INDIA ---
const ALL_BANKS = [
  {
    id: "unionbank",
    name: "Union Bank of India - XX6244",
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTQASHyp9fPnRYB1mhY2fOn3Rsks9vJj2ch5T3H-zu8w&s=10",
    subText: "Check Balance",
    isSuperfast: false,
  },
];

export default function PaymentScreen() {
  const router = useRouter();

  const { merchantName, upiId, amount, note, currency } = useLocalSearchParams<{
    merchantName: string;
    upiId: string;
    amount: string;
    note: string;
    currency: string;
  }>();

  const [enteredAmount, setEnteredAmount] = useState(amount || "");
  const [message, setMessage] = useState("");
  const [showMessageInput, setShowMessageInput] = useState(false);
  const [showBankSelection, setShowBankSelection] = useState(false);

  // Set default selected bank to our single bank ID
  const [selectedBank, setSelectedBank] = useState<string>("unionbank");

  // --- DYNAMIC DATA FROM QR + YOUR MERCHANT LOGIC ---
  const displayName = merchantName || "Merchant";
  const displayUpi = upiId || "merchant@upi";

  // Fetch the dynamic logo & brand color using YOUR merchant.tsx registry
  const merchantInfo = getMerchantInfo(displayUpi, displayName);
  const avatarLetter = displayName.charAt(0).toUpperCase();

  // --- LOGIC UNTOUCHED ---
  const handleContinue = () => {
    const finalAmount = Number(enteredAmount);

    if (isNaN(finalAmount) || finalAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }

    router.push({
      pathname: "/upi-pin",
      params: {
        merchantName,
        upiId,
        amount: finalAmount.toString(),
        note: message || note || "",
        currency,
      },
    });
  };

  const handlePaySecurely = () => {
    const finalAmount = Number(enteredAmount);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    setShowBankSelection(false);
    handleContinue();
  };

  const handleLinkBank = useCallback(() => {
    Alert.prompt(
      "Link Bank Account",
      "Enter your account number to link a new bank:",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Link",
          onPress: (accountNumber: string | undefined) => {
            if (accountNumber && accountNumber.length > 0) {
              Alert.alert(
                "Success",
                `Bank account ending in ${accountNumber.slice(-4)} linked successfully!`,
              );
            } else {
              Alert.alert("Error", "Please enter a valid account number.");
            }
          },
        },
      ],
    );
  }, []);

  // --- CUSTOM NUMPAD LOGIC ---
  const renderKey = (value: string | number, isBluePlus: boolean = false) => {
    if (value === "backspace") {
      return (
        <TouchableOpacity
          key="backspace"
          style={styles.key}
          activeOpacity={0.7}
          onPress={() => setEnteredAmount((prev) => prev.slice(0, -1))}
        >
          <MaterialIcons name="backspace" size={22} color="#002970" />
        </TouchableOpacity>
      );
    }

    if (isBluePlus) {
      return (
        <TouchableOpacity
          key="plus"
          style={[styles.key, styles.bluePlusKey]}
          activeOpacity={0.7}
          onPress={() => setEnteredAmount((prev) => prev + "+")}
        >
          <Text style={styles.bluePlusText}>+</Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={value}
        style={styles.key}
        activeOpacity={0.7}
        onPress={() => {
          if (enteredAmount === "0" && value !== ".") {
            setEnteredAmount(value.toString());
          } else {
            setEnteredAmount((prev) => prev + value.toString());
          }
        }}
      >
        <Text style={styles.keyText}>{value}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* --- TOP HEADER --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#002970" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          {/* AVATAR: Now just uses the standard Letter, like a generic UPI App */}
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{avatarLetter}</Text>
          </View>

          <Text style={styles.headerName}>{displayName}</Text>

          <View style={styles.upiRow}>
            <Text style={styles.headerUpi}>{displayUpi}</Text>

            {/* ✅ BRAND LOGO: Now displays NEXT to the UPI ID as requested */}
            <Image
              source={{ uri: merchantInfo.logo }}
              style={styles.upiBrandLogo}
            />

            <MaterialIcons
              name="verified"
              size={14}
              color="#00BAF2"
              style={{ marginLeft: 2 }}
            />
          </View>
        </View>

        <View style={{ width: 40 }} />
      </View>

      {/* --- AMOUNT DISPLAY --- */}
      <View style={styles.amountArea}>
        <View style={styles.amountWrapper}>
          <Text
            style={[
              styles.currencySymbol,
              enteredAmount ? styles.textActive : null,
            ]}
          >
            ₹
          </Text>
          <Text
            style={[
              styles.amountText,
              enteredAmount ? styles.textActive : null,
            ]}
          >
            {enteredAmount || "0"}
          </Text>
        </View>
      </View>

      {/* --- BOTTOM SECTION CONTAINER --- */}
      <View style={styles.bottomSection}>
        {/* --- PILLS ROW --- */}
        {!showMessageInput ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillsContainer}
          >
            <TouchableOpacity style={styles.pill}>
              <Text style={styles.pillText}>🪙 Investment</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pill}>
              <Text style={styles.pillText}>💰 EMI and Loans</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pill, styles.pillDashed]}
              onPress={() => setShowMessageInput(true)}
            >
              <Text style={styles.pillText}>+ Type Message</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : (
          <View style={styles.messageInputContainer}>
            <TextInput
              style={styles.messageInput}
              placeholder="Type a message..."
              placeholderTextColor="#888"
              value={message}
              onChangeText={setMessage}
              autoFocus
            />
            <TouchableOpacity onPress={() => setShowMessageInput(false)}>
              <MaterialIcons name="close" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        )}

        {/* --- MAIN PROCEED BUTTON --- */}
        <TouchableOpacity
          style={styles.mainProceedBtn}
          activeOpacity={0.85}
          onPress={() => setShowBankSelection(true)}
        >
          <MaterialIcons
            name="lock"
            size={18}
            color="#FFFFFF"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.mainProceedText}>Proceed Securely</Text>
        </TouchableOpacity>

        {/* --- NUMPAD --- */}
        <View style={styles.keypad}>
          <View style={styles.row}>
            {renderKey(1)}
            {renderKey(2)}
            {renderKey(3)}
          </View>
          <View style={styles.row}>
            {renderKey(4)}
            {renderKey(5)}
            {renderKey(6)}
          </View>
          <View style={styles.row}>
            {renderKey(7)}
            {renderKey(8)}
            {renderKey(9)}
          </View>
          <View style={styles.row}>
            {/* Dot removed, exactly 3 columns align correctly */}
            {renderKey("+", true)}
            {renderKey(0)}
            {renderKey("backspace")}
          </View>
        </View>
      </View>

      {/* --- BANK SELECTION POPUP (MODAL) --- */}
      <Modal
        visible={showBankSelection}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowBankSelection(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackgroundTouch}
            activeOpacity={1}
            onPress={() => setShowBankSelection(false)}
          />

          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              <Text style={styles.sheetHeaderText}>
                Pay ₹{enteredAmount || "0"} from
              </Text>

              {ALL_BANKS.map((bank) => (
                <TouchableOpacity
                  key={bank.id}
                  style={[
                    styles.bankItem,
                    selectedBank === bank.id && styles.bankItemSelected,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => setSelectedBank(bank.id)}
                >
                  <View style={styles.bankLeft}>
                    <Image
                      source={{ uri: bank.logo }}
                      style={styles.bankLogo}
                    />
                    <View>
                      <Text style={styles.bankName}>{bank.name}</Text>
                      <Text style={styles.bankSubText}>{bank.subText}</Text>
                      {bank.isSuperfast && (
                        <View style={styles.superfastBadge}>
                          <MaterialIcons
                            name="flash-on"
                            size={12}
                            color="#D97706"
                          />
                          <Text style={styles.superfastText}>
                            Superfast Payments
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View
                    style={[
                      styles.radioCircle,
                      selectedBank === bank.id && styles.radioCircleSelected,
                    ]}
                  >
                    {selectedBank === bank.id && (
                      <MaterialIcons name="check" size={14} color="#FFFFFF" />
                    )}
                  </View>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={styles.linkBankItem}
                onPress={handleLinkBank}
              >
                <MaterialIcons
                  name="add-circle-outline"
                  size={24}
                  color="#00BAF2"
                />
                <Text style={styles.linkBankText}>Link Bank Account</Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.bottomBtnContainer}>
              <TouchableOpacity
                style={styles.paySecurelyBtn}
                activeOpacity={0.85}
                onPress={handlePaySecurely}
              >
                <View style={styles.payBtnRow}>
                  <MaterialIcons name="lock" size={18} color="#FFFFFF" />
                  <Text style={styles.paySecurelyText}>
                    Pay Securely ₹{enteredAmount || "0"}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={styles.poweredByRow}>
                <Text style={styles.poweredText}>Paytm</Text>
                <Text style={styles.poweredSmall}> | Powered by </Text>
                <Text
                  style={{ fontWeight: "800", color: "#002970", fontSize: 13 }}
                >
                  UPI
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// --- STYLES (UNTOUCHED, ONLY ADDED upiBrandLogo) ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#E0F5FF",
    borderWidth: 1.5,
    borderColor: "#00BAF2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    shadowColor: "#00BAF2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#002970",
  },
  headerName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
    textAlign: "center",
  },
  upiRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  headerUpi: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "500",
  },
  // ✅ NEW STYLE: The logo right next to the UPI ID
  upiBrandLogo: {
    width: 16,
    height: 16,
    resizeMode: "contain",
    marginLeft: 6,
    borderRadius: 4, // Slight curve for a pill/badge feel
  },
  amountArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  amountWrapper: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  currencySymbol: {
    fontSize: 36,
    fontWeight: "600",
    color: "#CBD5E1",
    marginRight: 6,
  },
  amountText: {
    fontSize: 76,
    fontWeight: "700",
    color: "#CBD5E1",
    letterSpacing: -1,
  },
  textActive: {
    color: "#002970",
  },
  bottomSection: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 24 : 16,
  },
  pillsContainer: {
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  pill: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  pillDashed: {
    borderStyle: "dashed",
    borderColor: "#00BAF2",
    backgroundColor: "#F0F9FF",
  },
  pillText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
  },
  messageInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#00BAF2",
  },
  messageInput: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
    paddingVertical: 4,
  },
  mainProceedBtn: {
    width: "100%",
    backgroundColor: "#00BAF2",
    flexDirection: "row",
    paddingVertical: 16,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#00BAF2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  mainProceedText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
    letterSpacing: 0.3,
  },
  keypad: {
    width: "100%",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  key: {
    flex: 1,
    height: 58,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  keyText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#0F172A",
  },
  bluePlusKey: {
    backgroundColor: "#E0F5FF",
    borderColor: "#B9E6FE",
  },
  bluePlusText: {
    color: "#00BAF2",
    fontSize: 26,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.6)",
  },
  modalBackgroundTouch: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    maxHeight: "85%",
  },
  sheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: "#CBD5E1",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetHeaderText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 16,
  },
  bankItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#F1F5F9",
    backgroundColor: "#FFFFFF",
    marginBottom: 10,
  },
  bankItemSelected: {
    borderColor: "#00BAF2",
    backgroundColor: "#F0F9FF",
  },
  bankLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  bankLogo: {
    width: 38,
    height: 38,
    resizeMode: "contain",
    marginRight: 14,
  },
  bankName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0F172A",
  },
  bankSubText: {
    fontSize: 13,
    color: "#00BAF2",
    fontWeight: "500",
    marginTop: 2,
  },
  superfastBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 4,
    alignSelf: "flex-start",
  },
  superfastText: {
    fontSize: 11,
    color: "#92400E",
    fontWeight: "600",
    marginLeft: 4,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#CBD5E1",
    justifyContent: "center",
    alignItems: "center",
  },
  radioCircleSelected: {
    backgroundColor: "#00BAF2",
    borderColor: "#00BAF2",
  },
  linkBankItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  linkBankText: {
    fontSize: 16,
    color: "#00BAF2",
    fontWeight: "600",
    marginLeft: 10,
  },
  bottomBtnContainer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 8,
    alignItems: "center",
  },
  paySecurelyBtn: {
    width: "100%",
    backgroundColor: "#00BAF2",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 14,
    shadowColor: "#00BAF2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  payBtnRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  paySecurelyText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    marginLeft: 8,
  },
  poweredByRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  poweredText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#002970",
    letterSpacing: 0.5,
  },
  poweredSmall: {
    fontSize: 12,
    color: "#64748B",
  },
});
