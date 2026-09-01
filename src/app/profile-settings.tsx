import { MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ActionSheetIOS,
    Alert,
    Animated,
    Image,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// --- Storage Imports ---
import { getBalance } from "../storage/balanceStorage";
import {
    getTotalSpent,
    getTransactionCount,
} from "../storage/transactionStorage";
import {
    BankAccount,
    getAllBanks,
    getUser,
    linkBank,
    setPrimaryBank,
    unlinkBank,
    updateMobile,
    updateName,
    updateProfilePhoto,
    updateUser,
    User,
} from "../storage/userStorage";

// ==========================================
// PAYTM THEME COLORS
// ==========================================
const PT = {
  blue: "#00BAF2",
  darkBlue: "#002970",
  white: "#FFFFFF",
  bg: "#F5F7FA",
  text: "#1E2022",
  gray: "#78828A",
  lightGray: "#F4F6F9",
  green: "#14AE5C",
  red: "#D32F2F",
  orange: "#FF9500",
  border: "#EEF2F6",
};

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [balance, setBalance] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [txnCount, setTxnCount] = useState(0);
  const [upiIds, setUpiIds] = useState<
    { id: string; upi: string; isPrimary: boolean }[]
  >([]);
  const [loading, setLoading] = useState(true);

  const [editName, setEditName] = useState("");
  const [editMobile, setEditMobile] = useState("");

  const [profileModal, setProfileModal] = useState(false);
  const [bankModal, setBankModal] = useState(false);
  const [upiModal, setUpiModal] = useState(false);
  const [securityModal, setSecurityModal] = useState(false);

  const [newBankName, setNewBankName] = useState("");
  const [newAccount, setNewAccount] = useState("");
  const [newIfsc, setNewIfsc] = useState("");
  const [newUpi, setNewUpi] = useState("");

  const [twoFactor, setTwoFactor] = useState(true);
  const [biometric, setBiometric] = useState(false);
  const [notifications, setNotifications] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(amount);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const u = await getUser();
      setUser(u);
      setEditName(u.name);
      setEditMobile(u.mobile);
      setBalance(await getBalance());
      setTotalSpent(await getTotalSpent());
      setTxnCount(await getTransactionCount());
      const allBanks = await getAllBanks();
      setBanks(allBanks);
      const list: { id: string; upi: string; isPrimary: boolean }[] = [];
      if (u.upiId) list.push({ id: "main", upi: u.upiId, isPrimary: true });
      allBanks
        .filter((b) => b.upiId)
        .forEach((b) =>
          list.push({ id: b.id, upi: b.upiId!, isPrimary: false }),
        );
      setUpiIds(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const pickImage = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!r.canceled && r.assets?.[0]) {
      await updateProfilePhoto(r.assets[0].uri);
      loadData();
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return Alert.alert("Permission Required");
    const r = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!r.canceled && r.assets?.[0]) {
      await updateProfilePhoto(r.assets[0].uri);
      loadData();
    }
  };

  const handleImageOptions = () => {
    Platform.OS === "ios"
      ? ActionSheetIOS.showActionSheetWithOptions(
          {
            options: [
              "Cancel",
              "Take Photo",
              "Choose from Gallery",
              "Remove Photo",
            ],
            cancelButtonIndex: 0,
            destructiveButtonIndex: 3,
          },
          (i) => {
            if (i === 1) takePhoto();
            if (i === 2) pickImage();
            if (i === 3) {
              updateProfilePhoto("");
              loadData();
            }
          },
        )
      : Alert.alert("Profile Picture", "Choose", [
          { text: "Cancel", style: "cancel" },
          { text: "Take Photo", onPress: takePhoto },
          { text: "Gallery", onPress: pickImage },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              await updateProfilePhoto("");
              loadData();
            },
          },
        ]);
  };

  const saveProfile = async () => {
    if (editName.trim().length < 3)
      return Alert.alert("Error", "Name too short");
    if (!/^[6-9]\d{9}$/.test(editMobile.trim()))
      return Alert.alert("Error", "Invalid mobile");
    await updateName(editName);
    await updateMobile(editMobile);
    await loadData();
    Alert.alert("Done", "Profile updated!");
    setProfileModal(false);
  };

  const addBank = async () => {
    if (!newBankName.trim() || !newAccount.trim())
      return Alert.alert("Error", "Fill all fields");
    const bank: BankAccount = {
      id: `bank_${Date.now()}`,
      bankName: newBankName,
      accountNumber: newAccount,
      ifscCode: newIfsc || "N/A",
      upiId: "",
      isPrimary: false,
    };
    if (await linkBank(bank)) {
      await loadData();
      setNewBankName("");
      setNewAccount("");
      setNewIfsc("");
      setBankModal(false);
    } else Alert.alert("Error", "Bank already linked");
  };

  const deleteBank = (id: string) => {
    Alert.alert("Remove Bank", "Are you sure you want to remove this bank?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await unlinkBank(id);
          loadData();
        },
      },
    ]);
  };

  const makePrimary = async (id: string) => {
    await setPrimaryBank(id);
    loadData();
  };

  const addUpi = async () => {
    if (!newUpi.trim()) return Alert.alert("Error", "Enter UPI ID");
    await updateUser({ upiId: newUpi.trim() });
    await loadData();
    setNewUpi("");
    setUpiModal(false);
  };

  // ✅ DELETE UPI ID - DITTO PAYTM
  const deleteUpi = (id: string, upi: string) => {
    if (id === "main") {
      // Deleting primary UPI
      Alert.alert(
        "Remove UPI ID",
        `Are you sure you want to remove "${upi}"? This is your primary UPI ID.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: async () => {
              await updateUser({ upiId: "" });
              await loadData();
              Alert.alert("Removed", "UPI ID has been removed.");
            },
          },
        ],
      );
    } else {
      // Deleting bank-linked UPI
      Alert.alert(
        "Remove UPI ID",
        `This UPI ID is linked to a bank account. Remove the bank account to remove this UPI.`,
        [{ text: "OK", style: "default" }],
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={PT.white} />
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <Text style={{ color: PT.gray }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ==========================================
  // PAYTM-STYLE COMPONENTS
  // ==========================================

  const PaytmHeader = () => (
    <View style={styles.paytmHeader}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.headerIconBtn}
      >
        <MaterialIcons name="arrow-back" size={24} color={PT.text} />
      </TouchableOpacity>
      <Image
        source={{
          uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROL8NWJAxjnTyv9Cf-yW8RRCRDD9yoYbQdTnctEwvn7Q&s=10",
        }}
        style={styles.paytmLogo}
        resizeMode="contain"
      />
      <TouchableOpacity
        style={styles.headerIconBtn}
        onPress={() => router.push("/help-support" as any)}
      >
        <MaterialIcons name="headset-mic" size={22} color={PT.text} />
      </TouchableOpacity>
    </View>
  );

  const ProfileHeroCard = () => (
    <TouchableOpacity
      style={styles.heroCard}
      onPress={() => setProfileModal(true)}
      activeOpacity={0.9}
    >
      <View style={styles.heroLeft}>
        <View style={styles.heroAvatarContainer}>
          {user?.profilePhotoUri ? (
            <Image
              source={{ uri: user.profilePhotoUri }}
              style={styles.heroAvatar}
            />
          ) : (
            <View style={[styles.heroAvatar, styles.heroAvatarPlaceholder]}>
              <Text style={styles.heroAvatarText}>
                {user?.name
                  ?.split(" ")
                  .map((n) => n[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase() || "U"}
              </Text>
            </View>
          )}
          <View style={styles.heroAvatarBadge}>
            <MaterialIcons name="edit" size={10} color={PT.white} />
          </View>
        </View>
        <View style={styles.heroInfo}>
          <View style={styles.heroNameRow}>
            <Text style={styles.heroName}>{user?.name || "User"}</Text>
            <MaterialIcons name="verified" size={16} color={PT.blue} />
          </View>
          <Text style={styles.heroPhone}>+91 {user?.mobile || "N/A"}</Text>
          <Text style={styles.heroUpi}>{user?.upiId || "Add UPI ID"}</Text>
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#C0C0C0" />
    </TouchableOpacity>
  );

  const BalanceCard = () => (
    <View style={styles.balanceCard}>
      <View style={styles.balanceCardTop}>
        <View style={styles.balanceLabelRow}>
          <MaterialIcons
            name="account-balance-wallet"
            size={18}
            color={PT.blue}
          />
          <Text style={styles.balanceLabel}>Paytm Balance</Text>
        </View>
        <Text style={styles.balanceAmount}>{formatCurrency(balance)}</Text>
      </View>
      <View style={styles.balanceActions}>
        <TouchableOpacity
          style={styles.balanceActionBtn}
          onPress={() => router.push("/add-money" as any)}
        >
          <MaterialIcons name="add" size={16} color={PT.darkBlue} />
          <Text style={styles.balanceActionText}>Add Money</Text>
        </TouchableOpacity>
        <View style={styles.balanceActionDivider} />
        <TouchableOpacity
          style={styles.balanceActionBtn}
          onPress={() => router.push("/history" as any)}
        >
          <MaterialIcons name="send" size={16} color={PT.darkBlue} />
          <Text style={styles.balanceActionText}>History</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const QuickActionsGrid = () => (
    <View style={styles.quickActionsCard}>
      <Text style={styles.cardTitle}>Quick Actions</Text>
      <View style={styles.quickActionsRow}>
        {[
          {
            icon: "receipt-long",
            label: "History",
            color: "#E3F2FD",
            iconColor: PT.blue,
            route: "/history",
          },
          {
            icon: "account-balance",
            label: "Bank",
            color: "#E8F5E9",
            iconColor: PT.green,
            route: "",
          },
          {
            icon: "qr-code-2",
            label: "UPI IDs",
            color: "#FFF3E0",
            iconColor: PT.orange,
            route: "",
          },
          {
            icon: "security",
            label: "Security",
            color: "#F3E5F5",
            iconColor: "#9C27B0",
            route: "",
          },
        ].map((item, i) => (
          <TouchableOpacity
            key={i}
            style={styles.quickActionItem}
            onPress={() => {
              if (item.route === "/history") router.push(item.route as any);
              else if (item.label === "Bank") setBankModal(true);
              else if (item.label === "UPI IDs") setUpiModal(true);
              else if (item.label === "Security") setSecurityModal(true);
            }}
          >
            <View
              style={[styles.quickActionIcon, { backgroundColor: item.color }]}
            >
              <MaterialIcons
                name={item.icon as any}
                size={22}
                color={item.iconColor}
              />
            </View>
            <Text style={styles.quickActionLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const SectionHeader = ({
    title,
    action,
  }: {
    title: string;
    action?: { label: string; onPress: () => void };
  }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={action.onPress}>
          <Text style={styles.sectionAction}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const BankListItem = ({ bank }: { bank: BankAccount }) => (
    <View style={styles.listItem}>
      <View style={[styles.listIcon, { backgroundColor: "#E8F0FE" }]}>
        <MaterialIcons name="account-balance" size={20} color={PT.darkBlue} />
      </View>
      <View style={styles.listContent}>
        <View style={styles.listTitleRow}>
          <Text style={styles.listTitle}>{bank.bankName}</Text>
          {bank.isPrimary && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>Primary</Text>
            </View>
          )}
        </View>
        <Text style={styles.listSubtitle}>A/c: {bank.accountNumber}</Text>
      </View>
      {!bank.isPrimary && (
        <TouchableOpacity
          onPress={() => deleteBank(bank.id)}
          style={styles.listAction}
        >
          <MaterialIcons name="delete-outline" size={20} color={PT.red} />
        </TouchableOpacity>
      )}
    </View>
  );

  // ✅ UPI LIST ITEM WITH DELETE - DITTO PAYTM
  const UpiListItem = ({
    item,
  }: {
    item: { id: string; upi: string; isPrimary: boolean };
  }) => (
    <View style={styles.listItem}>
      <View
        style={[
          styles.listIcon,
          { backgroundColor: item.isPrimary ? "#E8F5E9" : "#E8F0FE" },
        ]}
      >
        <MaterialIcons
          name="qr-code-2"
          size={20}
          color={item.isPrimary ? PT.green : PT.darkBlue}
        />
      </View>
      <View style={styles.listContent}>
        <View style={styles.listTitleRow}>
          <Text style={styles.listTitle}>{item.upi}</Text>
          {item.isPrimary && (
            <View style={[styles.chip, { backgroundColor: "#E8F5E9" }]}>
              <Text style={[styles.chipText, { color: PT.green }]}>
                Primary
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.listSubtitle}>
          {item.isPrimary ? "Default UPI ID" : "Linked to Bank"}
        </Text>
      </View>
      {/* ✅ DELETE BUTTON - ALWAYS VISIBLE */}
      <TouchableOpacity
        onPress={() => deleteUpi(item.id, item.upi)}
        style={styles.listAction}
      >
        <MaterialIcons name="delete-outline" size={20} color={PT.red} />
      </TouchableOpacity>
    </View>
  );

  const MenuItem = ({ icon, title, subtitle, onPress, rightElement }: any) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={[styles.listIcon, { backgroundColor: PT.lightGray }]}>
        <MaterialIcons name={icon} size={20} color={PT.darkBlue} />
      </View>
      <View style={styles.listContent}>
        <Text style={styles.listTitle}>{title}</Text>
        {subtitle && <Text style={styles.listSubtitle}>{subtitle}</Text>}
      </View>
      {rightElement || (
        <MaterialIcons name="chevron-right" size={22} color="#C0C0C0" />
      )}
    </TouchableOpacity>
  );

  // ==========================================
  // MAIN RENDER
  // ==========================================
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={PT.white} />

      <PaytmHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          <ProfileHeroCard />
          <BalanceCard />
          <QuickActionsGrid />

          {/* Bank Accounts */}
          <SectionHeader
            title="Bank Accounts"
            action={{ label: "Manage", onPress: () => setBankModal(true) }}
          />
          <View style={styles.whiteCard}>
            {banks.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialIcons name="account-balance" size={32} color="#DDD" />
                <Text style={styles.emptyText}>No bank accounts linked</Text>
                <TouchableOpacity
                  style={styles.emptyBtn}
                  onPress={() => setBankModal(true)}
                >
                  <Text style={styles.emptyBtnText}>Link Bank Account</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {banks.slice(0, 2).map((b) => (
                  <BankListItem key={b.id} bank={b} />
                ))}
                {banks.length > 2 && (
                  <TouchableOpacity
                    style={styles.viewAllBtn}
                    onPress={() => setBankModal(true)}
                  >
                    <Text style={styles.viewAllText}>
                      View all {banks.length} accounts
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          {/* UPI IDs - WITH DELETE */}
          <SectionHeader
            title="UPI IDs"
            action={{ label: "Manage", onPress: () => setUpiModal(true) }}
          />
          <View style={styles.whiteCard}>
            {upiIds.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialIcons name="qr-code-2" size={32} color="#DDD" />
                <Text style={styles.emptyText}>No UPI IDs added</Text>
                <TouchableOpacity
                  style={styles.emptyBtn}
                  onPress={() => setUpiModal(true)}
                >
                  <Text style={styles.emptyBtnText}>Add UPI ID</Text>
                </TouchableOpacity>
              </View>
            ) : (
              upiIds.map((u) => <UpiListItem key={u.id} item={u} />)
            )}
          </View>

          {/* Settings */}
          <SectionHeader title="Settings & Preferences" />
          <View style={styles.whiteCard}>
            <MenuItem
              icon="security"
              title="Security & Privacy"
              subtitle="2FA, Biometric, UPI PIN"
              onPress={() => setSecurityModal(true)}
            />
            <View style={styles.divider} />
            <View style={styles.menuItem}>
              <View
                style={[styles.listIcon, { backgroundColor: PT.lightGray }]}
              >
                <MaterialIcons
                  name="notifications"
                  size={20}
                  color={PT.darkBlue}
                />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Notifications</Text>
                <Text style={styles.listSubtitle}>Payment alerts & offers</Text>
              </View>
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: "#DDD", true: PT.blue }}
                thumbColor={PT.white}
              />
            </View>
            <View style={styles.divider} />
            <MenuItem
              icon="language"
              title="Language"
              subtitle="English"
              onPress={() => Alert.alert("Coming Soon")}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="dark-mode"
              title="Appearance"
              subtitle="Light mode"
              onPress={() => Alert.alert("Coming Soon")}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="support-agent"
              title="Help & Support"
              subtitle="FAQs, Contact us"
              onPress={() => router.push("/help" as any)}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="info"
              title="About Paytm"
              subtitle={`Version 10.8.0`}
              onPress={() =>
                Alert.alert("Paytm", "India's Most Trusted Payments App")
              }
            />
          </View>

          {/* KYC Section */}
          <SectionHeader title="KYC Details" />
          <View style={styles.whiteCard}>
            <View style={styles.kycStatusRow}>
              <MaterialIcons name="verified-user" size={24} color={PT.green} />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.kycTitle}>Full KYC Verified</Text>
                <Text style={styles.kycSubtitle}>
                  PAN: AYUCH2702H • Aadhaar: XXXX-XXXX-8577
                </Text>
              </View>
              <View style={[styles.chip, { backgroundColor: "#E8F5E9" }]}>
                <Text style={[styles.chipText, { color: PT.green }]}>
                  Active
                </Text>
              </View>
            </View>
          </View>

          {/* Logout */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              Alert.alert("Logout", "Are you sure you want to logout?", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Logout",
                  style: "destructive",
                  onPress: () => router.replace("/"),
                },
              ]);
            }}
          >
            <MaterialIcons name="logout" size={20} color={PT.red} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Paytm</Text>
            <Text style={styles.footerDivider}>|</Text>
            <Text style={styles.footerSubtext}>
              India's Most Trusted Payments App
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* ========================================== */}
      {/* MODALS */}
      {/* ========================================== */}

      {/* Edit Profile Modal */}
      <Modal
        visible={profileModal}
        transparent
        animationType="slide"
        onRequestClose={() => setProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setProfileModal(false)}>
                <MaterialIcons name="close" size={24} color={PT.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ padding: 20 }}>
              <TouchableOpacity
                onPress={handleImageOptions}
                style={styles.modalAvatarContainer}
              >
                {user?.profilePhotoUri ? (
                  <Image
                    source={{ uri: user.profilePhotoUri }}
                    style={styles.modalAvatar}
                  />
                ) : (
                  <View
                    style={[styles.modalAvatar, styles.modalAvatarPlaceholder]}
                  >
                    <MaterialIcons name="person" size={36} color={PT.white} />
                  </View>
                )}
                <View style={styles.modalAvatarBadge}>
                  <MaterialIcons name="camera-alt" size={14} color={PT.white} />
                </View>
                <Text style={styles.modalAvatarLabel}>Change Photo</Text>
              </TouchableOpacity>

              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter your full name"
                placeholderTextColor="#999"
              />

              <Text style={styles.inputLabel}>Mobile Number</Text>
              <TextInput
                style={styles.input}
                value={editMobile}
                onChangeText={setEditMobile}
                placeholder="Enter mobile number"
                keyboardType="phone-pad"
                placeholderTextColor="#999"
              />

              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                value="user@email.com"
                editable={false}
                placeholderTextColor="#999"
              />

              <TouchableOpacity style={styles.saveBtn} onPress={saveProfile}>
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Bank Modal */}
      <Modal
        visible={bankModal}
        transparent
        animationType="slide"
        onRequestClose={() => setBankModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Bank Accounts</Text>
              <TouchableOpacity onPress={() => setBankModal(false)}>
                <MaterialIcons name="close" size={24} color={PT.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ padding: 20 }}>
              {banks.map((b) => (
                <View key={b.id} style={styles.bankModalItem}>
                  <View
                    style={[styles.listIcon, { backgroundColor: "#E8F0FE" }]}
                  >
                    <MaterialIcons
                      name="account-balance"
                      size={20}
                      color={PT.darkBlue}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listTitle}>
                      {b.bankName} {b.isPrimary ? "⭐" : ""}
                    </Text>
                    <Text style={styles.listSubtitle}>
                      A/c: {b.accountNumber} | IFSC: {b.ifscCode}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {!b.isPrimary && (
                      <TouchableOpacity
                        onPress={() => makePrimary(b.id)}
                        style={styles.smallBtn}
                      >
                        <Text style={styles.smallBtnText}>Set Primary</Text>
                      </TouchableOpacity>
                    )}
                    {!b.isPrimary && (
                      <TouchableOpacity onPress={() => deleteBank(b.id)}>
                        <MaterialIcons
                          name="delete-outline"
                          size={20}
                          color={PT.red}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
              <View style={styles.divider} />
              <Text style={[styles.inputLabel, { marginTop: 8 }]}>
                Link New Bank Account
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Bank Name (e.g. SBI)"
                value={newBankName}
                onChangeText={setNewBankName}
                placeholderTextColor="#999"
              />
              <TextInput
                style={styles.input}
                placeholder="Account Number"
                value={newAccount}
                onChangeText={setNewAccount}
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
              <TextInput
                style={styles.input}
                placeholder="IFSC Code"
                value={newIfsc}
                onChangeText={setNewIfsc}
                autoCapitalize="characters"
                placeholderTextColor="#999"
              />
              <TouchableOpacity style={styles.saveBtn} onPress={addBank}>
                <Text style={styles.saveBtnText}>Link Bank Account</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ✅ UPI MODAL - WITH DELETE - DITTO PAYTM */}
      <Modal
        visible={upiModal}
        transparent
        animationType="slide"
        onRequestClose={() => setUpiModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>UPI IDs</Text>
              <TouchableOpacity onPress={() => setUpiModal(false)}>
                <MaterialIcons name="close" size={24} color={PT.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ padding: 20 }}>
              {upiIds.map((u) => (
                <View key={u.id} style={styles.bankModalItem}>
                  <View
                    style={[
                      styles.listIcon,
                      { backgroundColor: u.isPrimary ? "#E8F5E9" : "#E8F0FE" },
                    ]}
                  >
                    <MaterialIcons
                      name="qr-code-2"
                      size={20}
                      color={u.isPrimary ? PT.green : PT.darkBlue}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Text style={styles.listTitle}>{u.upi}</Text>
                      {u.isPrimary && (
                        <View
                          style={[styles.chip, { backgroundColor: "#E8F5E9" }]}
                        >
                          <Text style={[styles.chipText, { color: PT.green }]}>
                            Primary
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.listSubtitle}>
                      {u.isPrimary
                        ? "Default UPI ID"
                        : "Linked to Bank Account"}
                    </Text>
                  </View>
                  {/* ✅ DELETE BUTTON IN MODAL */}
                  <TouchableOpacity onPress={() => deleteUpi(u.id, u.upi)}>
                    <MaterialIcons
                      name="delete-outline"
                      size={20}
                      color={PT.red}
                    />
                  </TouchableOpacity>
                </View>
              ))}
              <View style={styles.divider} />
              <Text style={[styles.inputLabel, { marginTop: 8 }]}>
                Add New UPI ID
              </Text>
              <TextInput
                style={styles.input}
                placeholder="yourname@okaxis"
                value={newUpi}
                onChangeText={setNewUpi}
                autoCapitalize="none"
                placeholderTextColor="#999"
              />
              <TouchableOpacity style={styles.saveBtn} onPress={addUpi}>
                <Text style={styles.saveBtnText}>Add UPI ID</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Security Modal */}
      <Modal
        visible={securityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setSecurityModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Security & Privacy</Text>
              <TouchableOpacity onPress={() => setSecurityModal(false)}>
                <MaterialIcons name="close" size={24} color={PT.text} />
              </TouchableOpacity>
            </View>
            <View style={{ padding: 20 }}>
              <View style={styles.securityItem}>
                <MaterialIcons name="lock" size={22} color={PT.darkBlue} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.listTitle}>
                    Two-Factor Authentication
                  </Text>
                  <Text style={styles.listSubtitle}>
                    Add an extra layer of security
                  </Text>
                </View>
                <Switch
                  value={twoFactor}
                  onValueChange={setTwoFactor}
                  trackColor={{ false: "#DDD", true: PT.blue }}
                  thumbColor={PT.white}
                />
              </View>
              <View style={styles.divider} />
              <View style={styles.securityItem}>
                <MaterialIcons
                  name="fingerprint"
                  size={22}
                  color={PT.darkBlue}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.listTitle}>Biometric Login</Text>
                  <Text style={styles.listSubtitle}>
                    Use fingerprint or face ID
                  </Text>
                </View>
                <Switch
                  value={biometric}
                  onValueChange={setBiometric}
                  trackColor={{ false: "#DDD", true: PT.blue }}
                  thumbColor={PT.white}
                />
              </View>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.securityActionBtn}
                onPress={() => Alert.alert("Coming Soon")}
              >
                <MaterialIcons
                  name="lock-reset"
                  size={20}
                  color={PT.darkBlue}
                />
                <Text style={styles.securityActionText}>Change UPI PIN</Text>
                <MaterialIcons name="chevron-right" size={20} color="#C0C0C0" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.securityActionBtn}
                onPress={() => Alert.alert("Coming Soon")}
              >
                <MaterialIcons name="history" size={20} color={PT.darkBlue} />
                <Text style={styles.securityActionText}>Login Activity</Text>
                <MaterialIcons name="chevron-right" size={20} color="#C0C0C0" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.securityActionBtn, { borderColor: "#FFCDD2" }]}
                onPress={() =>
                  Alert.alert("Delete Account", "This action cannot be undone.")
                }
              >
                <MaterialIcons name="delete-forever" size={20} color={PT.red} />
                <Text style={[styles.securityActionText, { color: PT.red }]}>
                  Delete Account
                </Text>
                <MaterialIcons name="chevron-right" size={20} color="#C0C0C0" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ==========================================
// PAYTM STYLES
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PT.bg },

  // Header
  paytmHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: PT.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: PT.border,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  paytmLogo: { width: 200, height: 45 },

  // Hero Card
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PT.white,
    marginHorizontal: 14,
    marginTop: 14,
    borderRadius: 16,
    padding: 16,
    justifyContent: "space-between",
  },
  heroLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  heroAvatarContainer: { position: "relative" },
  heroAvatar: { width: 56, height: 56, borderRadius: 28 },
  heroAvatarPlaceholder: {
    backgroundColor: PT.darkBlue,
    justifyContent: "center",
    alignItems: "center",
  },
  heroAvatarText: { color: PT.white, fontSize: 20, fontWeight: "700" },
  heroAvatarBadge: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: PT.blue,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: PT.white,
  },
  heroInfo: { marginLeft: 14, flex: 1 },
  heroNameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  heroName: { fontSize: 17, fontWeight: "700", color: PT.text },
  heroPhone: { fontSize: 13, color: PT.gray, marginTop: 2 },
  heroUpi: { fontSize: 12, color: PT.blue, marginTop: 2 },

  // Balance Card
  balanceCard: {
    backgroundColor: PT.white,
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
  },
  balanceCardTop: { marginBottom: 14 },
  balanceLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  balanceLabel: { fontSize: 13, color: PT.gray, fontWeight: "500" },
  balanceAmount: { fontSize: 28, fontWeight: "800", color: PT.text },
  balanceActions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: PT.border,
    paddingTop: 12,
  },
  balanceActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  balanceActionDivider: { width: 1, backgroundColor: PT.border },
  balanceActionText: { fontSize: 13, fontWeight: "600", color: PT.darkBlue },

  // Quick Actions
  quickActionsCard: {
    backgroundColor: PT.white,
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: PT.text,
    marginBottom: 14,
  },
  quickActionsRow: { flexDirection: "row", justifyContent: "space-between" },
  quickActionItem: { alignItems: "center", width: "22%" },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: PT.text,
    textAlign: "center",
  },

  // Section
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: PT.text },
  sectionAction: { fontSize: 13, fontWeight: "600", color: PT.blue },

  // White Card
  whiteCard: {
    backgroundColor: PT.white,
    marginHorizontal: 14,
    borderRadius: 16,
    overflow: "hidden",
  },

  // List Item
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: PT.border,
  },
  listIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  listContent: { flex: 1 },
  listTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  listTitle: { fontSize: 14, fontWeight: "600", color: PT.text },
  listSubtitle: { fontSize: 12, color: PT.gray, marginTop: 2 },
  listAction: { padding: 8 },

  // Chip
  chip: {
    backgroundColor: "#E8F0FE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  chipText: { fontSize: 10, fontWeight: "600", color: PT.darkBlue },

  // View All
  viewAllBtn: {
    padding: 14,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: PT.border,
  },
  viewAllText: { fontSize: 13, fontWeight: "600", color: PT.blue },

  // Empty State
  emptyState: { padding: 24, alignItems: "center" },
  emptyText: { fontSize: 13, color: PT.gray, marginTop: 8, marginBottom: 12 },
  emptyBtn: {
    backgroundColor: PT.blue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyBtnText: { color: PT.white, fontSize: 13, fontWeight: "600" },

  // Menu Item
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  divider: { height: 1, backgroundColor: PT.border, marginHorizontal: 14 },

  // KYC
  kycStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  kycTitle: { fontSize: 14, fontWeight: "600", color: PT.text },
  kycSubtitle: { fontSize: 12, color: PT.gray, marginTop: 2 },

  // Logout
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 14,
    marginTop: 24,
    padding: 16,
    backgroundColor: PT.white,
    borderRadius: 16,
    gap: 8,
  },
  logoutText: { fontSize: 15, fontWeight: "600", color: PT.red },

  // Footer
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    gap: 6,
  },
  footerText: { fontSize: 13, fontWeight: "700", color: PT.darkBlue },
  footerDivider: { fontSize: 13, color: "#CCC" },
  footerSubtext: { fontSize: 11, color: PT.gray },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: PT.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "88%",
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#DDD",
    alignSelf: "center",
    marginTop: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: PT.border,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: PT.text },

  // Modal Avatar
  modalAvatarContainer: { alignItems: "center", marginBottom: 20 },
  modalAvatar: { width: 80, height: 80, borderRadius: 40 },
  modalAvatarPlaceholder: {
    backgroundColor: PT.darkBlue,
    justifyContent: "center",
    alignItems: "center",
  },
  modalAvatarBadge: {
    position: "absolute",
    bottom: 0,
    right: "35%",
    backgroundColor: PT.blue,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: PT.white,
  },
  modalAvatarLabel: {
    color: PT.blue,
    fontSize: 13,
    fontWeight: "500",
    marginTop: 10,
  },

  // Inputs
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: PT.text,
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: PT.text,
    backgroundColor: "#FAFAFA",
  },
  saveBtn: {
    backgroundColor: PT.darkBlue,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 24,
  },
  saveBtnText: { color: PT.white, fontSize: 16, fontWeight: "700" },

  // Bank Modal Item
  bankModalItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: PT.border,
    gap: 12,
  },
  smallBtn: {
    backgroundColor: "#E8F0FE",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  smallBtnText: { fontSize: 11, fontWeight: "600", color: PT.darkBlue },

  // Security
  securityItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  securityActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: PT.lightGray,
    borderRadius: 12,
    marginTop: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: PT.border,
  },
  securityActionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: PT.darkBlue,
  },
});
