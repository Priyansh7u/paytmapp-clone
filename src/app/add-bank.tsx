import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

// --- Existing Storage Imports ---
import { BankAccount, getAllBanks, linkBank } from "../storage/userStorage";

export default function AddBankScreen() {
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [upiId, setUp] = useState("");
  const [loading, setLoading] = useState(false);

  // --- UNTOUCHED BACKEND LOGIC ---
  const handleAddBank = async () => {
    if (
      !bankName.trim() ||
      !accountNumber.trim() ||
      !ifscCode.trim() ||
      !upiId.trim()
    ) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      // 1. Check for duplicate account number
      const allBanks = await getAllBanks();
      const isDuplicate = allBanks.some(
        (bank) => bank.accountNumber === accountNumber.trim(),
      );

      if (isDuplicate) {
        Alert.alert("Error", "This account number is already linked.");
        setLoading(false);
        return;
      }

      // 2. Create new bank object
      const newBank: BankAccount = {
        id: `bank_${Date.now()}`,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim(),
        upiId: upiId.trim(),
        isPrimary: false,
      };

      // 3. Link the bank using existing storage function
      const success = await linkBank(newBank);
      if (success) {
        Alert.alert("Success", "Bank account linked successfully!");
        router.back();
      } else {
        Alert.alert("Error", "Could not link bank account.");
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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
            <Image
              source={{
                uri: "https://cdn-icons-png.flaticon.com/512/2830/2830284.png",
              }}
              style={styles.heroIcon}
              resizeMode="contain"
            />
            <Text style={styles.heroTitle}>Link Bank Account</Text>
            <Text style={styles.heroSubtitle}>
              Securely link your bank account for fast and easy payments
            </Text>
          </View>

          {/* --- FORM FIELDS --- */}
          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Bank Name</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. State Bank of India"
                  placeholderTextColor="#999"
                  value={bankName}
                  onChangeText={setBankName}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Account Number</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter account number"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>IFSC Code</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. SBIN0001234"
                  placeholderTextColor="#999"
                  autoCapitalize="characters"
                  value={ifscCode}
                  onChangeText={setIfscCode}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>UPI ID</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. yourname@upi"
                  placeholderTextColor="#999"
                  autoCapitalize="none"
                  value={upiId}
                  onChangeText={setUp}
                />
              </View>
            </View>
          </View>
        </ScrollView>

        {/* --- STICKY FOOTER --- */}
        <View style={styles.footer}>
          <View style={styles.secureBadgeRow}>
            <MaterialIcons name="verified-user" size={16} color="#00A9FF" />
            <Text style={styles.secureBadgeText}>
              Your bank details are 100% secure with{" "}
              <Text style={{ color: "#00A9FF" }}>Paytm</Text>
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleAddBank}
            disabled={loading}
          >
            <Text style={styles.submitBtnText}>
              {loading ? "Linking Securely..." : "Proceed to Link Account"}
            </Text>
            {!loading && (
              <MaterialIcons name="chevron-right" size={24} color="#FFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
    alignItems: "center",
    marginTop: 24,
    marginBottom: 32,
  },
  heroIcon: {
    width: 56,
    height: 56,
    marginBottom: 16,
    opacity: 0.9,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#000",
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  formContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#000",
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    paddingHorizontal: 16,
    height: 56,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#000",
    fontWeight: "500",
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  secureBadgeRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  secureBadgeText: {
    fontSize: 12,
    color: "#888",
    marginLeft: 6,
  },
  submitBtn: {
    flexDirection: "row",
    backgroundColor: "#00A9FF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginRight: 4,
  },
});
