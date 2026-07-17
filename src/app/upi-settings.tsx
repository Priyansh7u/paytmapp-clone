import { FontAwesome5, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
// If you have userStorage, import it. If not, it uses defaults.
import { getUser } from "../storage/userStorage";

export default function PaymentSettingsScreen() {
  // --- STATE ---
  const [upiId, setUpiId] = useState("9870379631@fam");
  const [bankName] = useState("Union Bank Of India");
  const [accountNumber] = useState("XXXX XXXX 3048");
  const [accountHolder] = useState("Priyanshu");

  // Load actual user data if available
  useEffect(() => {
    const loadData = async () => {
      try {
        const user = await getUser();
        if (user) {
          setUpiId(user.upiId || "9870379631@fam");
        }
      } catch (e) {
        // Fallback to defaults
      }
    };
    loadData();
  }, []);

  // --- FUNCTIONS ---
  const handleChangePin = () => router.push("/pocket-money");
  const handleCheckBalance = () => router.push("/history");

  const handleRemoveAccount = () => {
    Alert.alert(
      "Remove Account",
      "Are you sure you want to remove this bank account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => Alert.alert("Removed", "Account removed (Demo)"),
        },
      ],
    );
  };

  const handleAddBank = () => router.push("/add-bank");

  const navigateTo = (route: string) => {
    Alert.alert("Navigate", `Going to: ${route}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={26} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Settings</Text>
        <TouchableOpacity>
          <MaterialIcons name="more-vert" size={26} color="#000" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.sectionTitle}>
          Primary bank account for{"\n"}receiving money
        </Text>

        {/* --- BANK CARD --- */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.radioCircle}>
              <View style={styles.radioInner} />
            </View>
            <Text style={styles.bankName}>{bankName}</Text>
            <MaterialIcons
              name="verified"
              size={18}
              color="#00BAF2"
              style={{ marginLeft: 6 }}
            />
          </View>

          <View style={styles.cardBody}>
            <Text style={styles.detailText}>
              Savings A/c No. - {accountNumber}
            </Text>
            <Text style={styles.detailText}>
              A/c Holder Name: {accountHolder}
            </Text>
          </View>

          {/* ✅ FINAL FIX: ALIGNED INSIDE THE CARD, NO WRAPPING */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={handleRemoveAccount}
              style={styles.removeBtn}
            >
              <Text style={styles.removeText}>Remove Account</Text>
            </TouchableOpacity>

            <View style={styles.btnContainer}>
              <TouchableOpacity
                onPress={handleChangePin}
                style={styles.outlineBtn}
              >
                <Text style={styles.outlineBtnText}>Change PIN</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCheckBalance}
                style={styles.outlineBtn}
              >
                <Text style={styles.outlineBtnText}>Check Balance</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.addBankRow} onPress={handleAddBank}>
          <Text style={styles.addBankText}>+ Add Another Bank Account</Text>
        </TouchableOpacity>

        <Text style={styles.otherSettingsTitle}>Other Settings</Text>
        <View style={styles.listCard}>
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigateTo("update app")}
          >
            <View style={styles.listIconWrapper}>
              <MaterialIcons name="qr-code" size={22} color="#444" />
            </View>
            <View style={styles.listTextContainer}>
              <Text style={styles.listTitle}>Manage UPI IDs</Text>
              <Text style={styles.listSubtitle}>
                Select the UPI ID visible to others
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#CCC" />
          </TouchableOpacity>

          <View style={styles.listDivider} />

          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigateTo("update app")}
          >
            <View style={styles.listIconWrapper}>
              <MaterialIcons name="notifications" size={22} color="#444" />
            </View>
            <View style={styles.listTextContainer}>
              <Text style={styles.listTitle}>Payment Requests</Text>
              <Text style={styles.listSubtitle}>
                View all requests received by you
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#CCC" />
          </TouchableOpacity>

          <View style={styles.listDivider} />

          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigateTo("update app")}
          >
            <View style={styles.listIconWrapper}>
              <MaterialIcons name="sync" size={22} color="#444" />
            </View>
            <View style={styles.listTextContainer}>
              <Text style={styles.listTitle}>UPI Automatic Payments</Text>
              <Text style={styles.listSubtitle}>
                Manage all your UPI Automatic Payments
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#CCC" />
          </TouchableOpacity>

          <View style={styles.listDivider} />

          <TouchableOpacity
            style={styles.listItem}
            onPress={() => navigateTo("update app")}
          >
            <View style={styles.listIconWrapper}>
              <FontAwesome5 name="chart-line" size={20} color="#444" />
            </View>
            <View style={styles.listTextContainer}>
              <Text style={styles.listTitle}>IPO Bid Requests</Text>
              <Text style={styles.listSubtitle}>
                View all your IPO bid requests
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#CCC" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F2F2F2",
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#000" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 20 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1A1A1A",
    lineHeight: 24,
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#00BAF2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#00BAF2",
  },
  bankName: { fontSize: 16, fontWeight: "600", color: "#000" },
  cardBody: { marginBottom: 16, paddingLeft: 28 },
  detailText: { fontSize: 13, color: "#666666", marginBottom: 4 },

  // ✅ FINAL FIX: STRICTLY INSIDE THE CARD
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    paddingTop: 12,
    width: "100%",
  },
  removeBtn: {
    paddingVertical: 4,
    justifyContent: "center",
  },
  removeText: {
    fontSize: 12, // Reduced size to fit
    color: "#666666",
    fontWeight: "500",
  },
  btnContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6, // Very small gap to keep them tight
  },
  outlineBtn: {
    paddingHorizontal: 10, // Reduced padding
    paddingVertical: 4, // Reduced padding
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#00BAF2",
    justifyContent: "center",
    alignItems: "center",
  },
  outlineBtnText: {
    fontSize: 11, // Reduced font size
    color: "#00BAF2",
    fontWeight: "600",
    textAlign: "center",
  },

  addBankRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    marginBottom: 24,
  },
  addBankText: { fontSize: 15, color: "#00BAF2", fontWeight: "500" },
  otherSettingsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 12,
  },
  listCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  listIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F5F5F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  listTextContainer: { flex: 1, marginRight: 8 },
  listTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginBottom: 4,
  },
  listSubtitle: { fontSize: 12, color: "#999999", lineHeight: 16 },
  listDivider: { height: 1, backgroundColor: "#F0F0F0", marginHorizontal: 16 },
});
