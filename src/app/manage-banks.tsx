import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    Alert,
    Image,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// --- Existing Storage Imports ---
import {
    BankAccount,
    getAllBanks,
    setPrimaryBank,
    unlinkBank,
} from "../storage/userStorage";

// ✅ NEW IMPORT: Notification System
import { saveNotification } from "../storage/notificationStorage";

export default function ManageBanksScreen() {
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadBanks = useCallback(async () => {
    const allBanks = await getAllBanks();
    setBanks(allBanks);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBanks();
    }, [loadBanks]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBanks();
    setRefreshing(false);
  };

  const handleSetPrimary = async (bankId: string) => {
    const success = await setPrimaryBank(bankId);
    if (success) {
      // ✅ NOTIFICATION: Primary Bank Changed
      const bank = banks.find((b) => b.id === bankId);
      try {
        await saveNotification({
          title: "Primary Bank Updated",
          message: `${bank?.bankName || "Bank"} is now your primary bank.`,
          type: "PRIMARY_BANK_CHANGED",
        });
      } catch (error) {
        console.error("Failed to save notification", error);
      }
      await loadBanks();
    } else {
      Alert.alert("Error", "Could not set primary bank.");
    }
  };

  const handleUnlink = async (bankId: string) => {
    Alert.alert("Unlink Bank", "Are you sure you want to unlink this bank?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Unlink",
        style: "destructive",
        onPress: async () => {
          const success = await unlinkBank(bankId);
          if (success) {
            // ✅ NOTIFICATION: Bank Removed
            const bank = banks.find((b) => b.id === bankId);
            try {
              await saveNotification({
                title: "Bank Removed",
                message: `${bank?.bankName || "Bank"} has been removed.`,
                type: "BANK_REMOVED",
              });
            } catch (error) {
              console.error("Failed to save notification", error);
            }
            await loadBanks();
          } else {
            Alert.alert("Error", "Could not unlink bank.");
          }
        },
      },
    ]);
  };

  // Triggered when user taps the "..." icon
  const handleMoreOptions = (bankId: string) => {
    Alert.alert("Manage Bank", "Choose an action for this account", [
      { text: "Make Primary", onPress: () => handleSetPrimary(bankId) },
      {
        text: "Unlink",
        style: "destructive",
        onPress: () => handleUnlink(bankId),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const primaryBank = banks.find((b) => b.isPrimary);
  const otherBanks = banks.filter((b) => !b.isPrimary);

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
        {/* Replace standard text with Paytm Logo if you have it locally, using dummy URL for exact visual copy */}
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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* --- HERO SECTION --- */}
        <View style={styles.heroSection}>
          <View style={styles.heroTextContainer}>
            <Text style={styles.heroTitle}>Manage Bank Accounts</Text>
            <Text style={styles.heroSubtitle}>
              Securely linked to your Paytm Payments Bank
            </Text>
          </View>
          <Image
            source={{
              uri: "https://cdn-icons-png.flaticon.com/512/2830/2830284.png", // Generic Bank Illustration placeholder
            }}
            style={styles.heroImage}
            resizeMode="contain"
          />
        </View>

        {banks.length === 0 ? (
          <View style={styles.empty}>
            <MaterialIcons name="account-balance" size={60} color="#CCC" />
            <Text style={styles.emptyText}>No banks linked yet</Text>
          </View>
        ) : (
          <>
            {/* --- PRIMARY BANK --- */}
            {primaryBank && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Primary Bank Account</Text>
                <View style={styles.primaryCard}>
                  {/* Using user-hosted URI logic for logo */}
                  <Image
                    source={{
                      uri:
                        (primaryBank as any).logoUrl ||
                        "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTQASHyp9fPnRYB1mhY2fOn3Rsks9vJj2ch5T3H-zu8w&s=10",
                    }}
                    style={styles.primaryBankLogo}
                    resizeMode="contain"
                  />
                  <View style={styles.primaryCardMiddle}>
                    <Text style={styles.primaryBankName}>
                      {primaryBank.bankName}
                    </Text>
                    <Text style={styles.primaryAccountNo}>
                      {primaryBank.accountNumber}
                    </Text>
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>
                        Primary Account
                      </Text>
                    </View>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    color="#00A9FF"
                  />
                </View>
              </View>
            )}

            {/* --- OTHER BANKS --- */}
            {otherBanks.length > 0 && (
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>Other Bank Accounts</Text>
                <View style={styles.otherBanksCard}>
                  {otherBanks.map((item, index) => (
                    <View
                      key={item.id}
                      style={[
                        styles.otherBankItem,
                        index === otherBanks.length - 1 && {
                          borderBottomWidth: 0,
                        },
                      ]}
                    >
                      <Image
                        source={{
                          uri:
                            (item as any).logoUrl ||
                            "https://cdn-icons-png.flaticon.com/512/2830/2830284.png",
                        }}
                        style={styles.otherBankLogo}
                        resizeMode="contain"
                      />
                      <View style={styles.otherBankMiddle}>
                        <Text style={styles.otherBankName}>
                          {item.bankName}
                        </Text>
                        <Text style={styles.otherAccountNo}>
                          {item.accountNumber}
                        </Text>
                        <Text style={styles.otherAccountType}>
                          Savings Account
                        </Text>
                      </View>

                      <View style={styles.otherBankRight}>
                        <TouchableOpacity onPress={() => {}}>
                          <Text style={styles.checkBalanceText}>
                            Check Balance
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.moreOptionsBtn}
                          onPress={() => handleMoreOptions(item.id)}
                        >
                          <MaterialIcons
                            name="more-horiz"
                            size={22}
                            color="#00A9FF"
                          />
                        </TouchableOpacity>
                        <MaterialIcons
                          name="chevron-right"
                          size={24}
                          color="#00A9FF"
                        />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        {/* --- ADD NEW BANK BUTTON --- */}
        <TouchableOpacity
          style={styles.addBankBtn}
          onPress={() => router.push("/add-bank")}
        >
          <View style={styles.addBankIconContainer}>
            <MaterialIcons name="account-balance" size={24} color="#00A9FF" />
            <View style={styles.addBankPlusBadge}>
              <MaterialIcons name="add" size={12} color="#FFF" />
            </View>
          </View>
          <Text style={styles.addBankBtnText}>Add New Bank Account</Text>
          <MaterialIcons name="chevron-right" size={24} color="#00A9FF" />
        </TouchableOpacity>

        {/* --- SECURITY FOOTER --- */}
        <View style={styles.securityFooter}>
          <MaterialIcons name="verified-user" size={32} color="#00A9FF" />
          <View style={styles.securityFooterTextContainer}>
            <Text style={styles.securityFooterTitle}>
              Your Money is Safe and Secure
            </Text>
            <Text style={styles.securityFooterSubtitle}>
              Your bank account details are secure with Paytm.{"\n"}We do not
              store your account credentials.
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color="#00A9FF" />
        </View>
      </ScrollView>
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
    marginTop: 12,
    marginBottom: 24,
  },
  heroTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#000",
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
  },
  heroImage: {
    width: 70,
    height: 70,
    opacity: 0.8,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  primaryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#EAEAEA",
  },
  primaryBankLogo: {
    width: 40,
    height: 40,
    marginRight: 16,
  },
  primaryCardMiddle: {
    flex: 1,
  },
  primaryBankName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  primaryAccountNo: {
    fontSize: 13,
    color: "#444",
    marginBottom: 8,
  },
  primaryBadge: {
    backgroundColor: "#E8F7F0",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
  },
  primaryBadgeText: {
    color: "#219653",
    fontSize: 11,
    fontWeight: "600",
  },
  otherBanksCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    overflow: "hidden",
  },
  otherBankItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EAEAEA",
  },
  otherBankLogo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 12,
  },
  otherBankMiddle: {
    flex: 1,
  },
  otherBankName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#000",
    marginBottom: 2,
  },
  otherAccountNo: {
    fontSize: 13,
    color: "#444",
    marginBottom: 2,
  },
  otherAccountType: {
    fontSize: 12,
    color: "#888",
  },
  otherBankRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkBalanceText: {
    color: "#00A9FF",
    fontSize: 13,
    fontWeight: "600",
    marginRight: 12,
  },
  moreOptionsBtn: {
    paddingHorizontal: 4,
    marginRight: 4,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
    marginTop: 12,
  },
  addBankBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#00A9FF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  addBankIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0F9FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  addBankPlusBadge: {
    position: "absolute",
    bottom: 6,
    right: 4,
    backgroundColor: "#00A9FF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FFF",
  },
  addBankBtnText: {
    flex: 1,
    color: "#00A9FF",
    fontWeight: "700",
    fontSize: 15,
  },
  securityFooter: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F9FA",
    padding: 16,
    borderRadius: 12,
  },
  securityFooterTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  securityFooterTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#000",
    marginBottom: 4,
  },
  securityFooterSubtitle: {
    fontSize: 11,
    color: "#666",
    lineHeight: 16,
  },
});
