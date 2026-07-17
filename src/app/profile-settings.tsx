import { MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActionSheetIOS,
    Alert,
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

// --- IMPORT YOUR REAL STORAGE ---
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

export default function ProfileSettingsScreen() {
  // --- DYNAMIC STATE (LOADED FROM STORAGE) ---
  const [user, setUser] = useState<User | null>(null);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [txnCount, setTxnCount] = useState(0);
  const [upiIds, setUpiIds] = useState<
    { id: string; upi: string; isPrimary: boolean }[]
  >([]);

  // --- LOCAL EDITING STATES (Fixed TypeScript Error) ---
  const [editName, setEditName] = useState("");
  const [editMobile, setEditMobile] = useState("");
  // These are purely UI states now, they won't save to storage (fixes TS error)
  const [editEmail, setEditEmail] = useState("codewithpriyanshu7@gmail.com");
  const [editDob, setEditDob] = useState("15/01/1998");
  const [editGender, setEditGender] = useState("Male");

  // --- UI STATE ---
  const [loading, setLoading] = useState(true);

  // --- MODAL STATES ---
  const [profileModal, setProfileModal] = useState(false);
  const [bankModal, setBankModal] = useState(false);
  const [upiModal, setUpiModal] = useState(false);
  const [securityModal, setSecurityModal] = useState(false);

  // --- STATIC MOCK DATA (For features not in storage yet) ---
  const [panNumber, setPanNumber] = useState("AYUCH2702H");
  const [aadhaarNumber, setAadhaarNumber] = useState("XXXX-XXXX-8577");
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [appVersion] = useState("Paytm");

  // --- LOCAL MODAL STATE ---
  const [newBankName, setNewBankName] = useState("");
  const [newAccount, setNewAccount] = useState("");
  const [newIfsc, setNewIfsc] = useState("");
  const [newUpi, setNewUpi] = useState("");

  // --- STATIC SETTINGS STATE ---
  const [twoFactor, setTwoFactor] = useState(true);
  const [biometric, setBiometric] = useState(false);

  // --- LOAD REAL DATA ---
  const loadAllData = async () => {
    setLoading(true);
    try {
      const userData = await getUser();
      setUser(userData);
      setEditName(userData.name);
      setEditMobile(userData.mobile);

      const allBanks = await getAllBanks();
      setBanks(allBanks);

      // Build dynamic UPI list from user's main UPI + bank UPIs
      const upiList = [];
      if (userData.upiId) {
        upiList.push({ id: "main_upi", upi: userData.upiId, isPrimary: true });
      }
      allBanks.forEach((bank) => {
        if (bank.upiId) {
          upiList.push({ id: bank.id, upi: bank.upiId, isPrimary: false });
        }
      });
      setUpiIds(upiList);

      const spent = await getTotalSpent();
      setTotalSpent(spent);

      const count = await getTransactionCount();
      setTxnCount(count);
    } catch (e) {
      console.error("Error loading profile data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // --- HANDLERS ---
  const handleBack = () => router.back();

  // --- IMAGE PICKER ---
  useEffect(() => {
    requestGalleryPermission();
  }, []);

  const requestGalleryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Please allow access to your gallery.",
      );
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      await updateProfilePhoto(uri);
      await loadAllData();
      Alert.alert("Success", "Profile picture updated successfully!");
      setProfileModal(false);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please allow access to your camera.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const uri = result.assets[0].uri;
      await updateProfilePhoto(uri);
      await loadAllData();
      Alert.alert("Success", "Profile picture updated successfully!");
      setProfileModal(false);
    }
  };

  const handleImageOptions = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancel", "Take Photo", "Choose from Gallery"],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) takePhoto();
          if (buttonIndex === 2) pickImage();
        },
      );
    } else {
      Alert.alert("Update Profile Picture", "Choose an option", [
        { text: "Cancel", style: "cancel" },
        { text: "Take Photo", onPress: takePhoto },
        { text: "Choose from Gallery", onPress: pickImage },
      ]);
    }
  };

  // --- DYNAMIC SAVE PROFILE (Fixed TypeScript Error) ---
  const saveProfile = async () => {
    try {
      if (editName.trim().length < 3) {
        Alert.alert("Error", "Name must be at least 3 characters.");
        return;
      }
      const mobileRegex = /^[6-9]\d{9}$/;
      if (!mobileRegex.test(editMobile.trim())) {
        Alert.alert(
          "Error",
          "Please enter a valid 10-digit Indian mobile number.",
        );
        return;
      }

      await updateName(editName);
      await updateMobile(editMobile);

      // NOTE: Email, DOB, and Gender are NOT saved to storage
      // because they don't exist in your User interface yet.
      // They are just UI states for now.

      await loadAllData();
      Alert.alert(
        "Profile Updated",
        "Your profile has been saved successfully.",
      );
      setProfileModal(false);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to save profile.");
    }
  };

  // --- DYNAMIC BANK CRUD ---
  const addBank = async () => {
    if (!newBankName.trim() || !newAccount.trim()) {
      Alert.alert("Error", "Please fill all bank details");
      return;
    }
    const newBank: BankAccount = {
      id: `bank_${Date.now()}`,
      bankName: newBankName,
      accountNumber: newAccount,
      ifscCode: newIfsc || "N/A",
      upiId: "",
      isPrimary: false,
    };
    const success = await linkBank(newBank);
    if (success) {
      await loadAllData();
      setNewBankName("");
      setNewAccount("");
      setNewIfsc("");
      Alert.alert("Success", "Bank account added successfully");
      setBankModal(false);
    } else {
      Alert.alert("Error", "Bank already linked or invalid details.");
    }
  };

  const deleteBank = async (bankId: string) => {
    Alert.alert("Remove Bank", "Are you sure you want to remove this bank?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          const success = await unlinkBank(bankId);
          if (success) {
            await loadAllData();
          } else {
            Alert.alert("Error", "Cannot remove primary bank.");
          }
        },
      },
    ]);
  };

  const makePrimaryBank = async (bankId: string) => {
    const success = await setPrimaryBank(bankId);
    if (success) {
      await loadAllData();
      Alert.alert("Success", "Primary bank updated!");
    } else {
      Alert.alert("Error", "Could not set as primary.");
    }
  };

  // --- DYNAMIC UPI CRUD ---
  const addUpi = async () => {
    if (!newUpi.trim()) {
      Alert.alert("Error", "Please enter a UPI ID");
      return;
    }
    try {
      await updateUser({ upiId: newUpi.trim() });
      await loadAllData();
      setNewUpi("");
      Alert.alert("Success", "UPI ID added/updated successfully");
      setUpiModal(false);
    } catch (e) {
      Alert.alert("Error", "Failed to update UPI.");
    }
  };

  const deleteUpi = async (upiId: string) => {
    Alert.alert("Remove UPI ID", "Are you sure you want to remove this UPI?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          if (upiId === user?.upiId) {
            await updateUser({ upiId: "" });
            await loadAllData();
            Alert.alert("Removed", "Primary UPI removed.");
          } else {
            Alert.alert("Info", "You cannot remove linked bank UPIs here.");
          }
        },
      },
    ]);
  };

  // ==========================================
  // PAYTM TEMPLATE UI COMPONENTS
  // ==========================================

  // 1. Profile Card (Paytm Style)
  const ProfileCard = () => (
    <TouchableOpacity
      style={styles.profileCard}
      onPress={() => setProfileModal(true)}
    >
      <View style={styles.profileCardLeft}>
        <View style={styles.profilePicWrapper}>
          {user?.profilePhotoUri ? (
            <Image
              source={{ uri: user.profilePhotoUri }}
              style={styles.profilePic}
            />
          ) : (
            <View style={styles.profilePicPlaceholder}>
              <MaterialIcons name="person" size={28} color="#fff" />
            </View>
          )}
          <View style={styles.profileEditIcon}>
            <MaterialIcons name="edit" size={14} color="#fff" />
          </View>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name || "User"}</Text>
          <Text style={styles.profileMobile}>{user?.mobile || "N/A"}</Text>
          <Text style={styles.profileUpi}>UPI: {user?.upiId || "N/A"}</Text>
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#C0C0C0" />
    </TouchableOpacity>
  );

  // 2. Section Divider with Title (Paytm Style)
  const SectionHeader = ({ title }: { title: string }) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  // 3. List Item (Paytm Style)
  const ListItem = ({
    icon,
    title,
    subtitle,
    onPress,
    isDestructive = false,
    showArrow = true,
    rightElement,
  }: {
    icon: any;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    isDestructive?: boolean;
    showArrow?: boolean;
    rightElement?: React.ReactNode;
  }) => (
    <TouchableOpacity
      style={styles.listItem}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={styles.listItemLeft}>
        <View style={styles.listIconWrapper}>
          <MaterialIcons
            name={icon}
            size={22}
            color={isDestructive ? "#D32F2F" : "#002970"}
          />
        </View>
        <View style={styles.listTextContainer}>
          <Text
            style={[styles.listTitle, isDestructive && styles.destructiveTitle]}
          >
            {title}
          </Text>
          {subtitle && <Text style={styles.listSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.listItemRight}>
        {rightElement}
        {showArrow && (
          <MaterialIcons name="chevron-right" size={24} color="#C0C0C0" />
        )}
      </View>
    </TouchableOpacity>
  );

  // 4. Bank Card (Paytm Style)
  const BankCard = ({
    bank,
    isPrimary,
  }: {
    bank: BankAccount;
    isPrimary: boolean;
  }) => (
    <View style={styles.bankCard}>
      <View style={styles.bankCardLeft}>
        <View style={styles.bankIconWrapper}>
          <MaterialIcons name="account-balance" size={24} color="#002970" />
        </View>
        <View style={styles.bankInfo}>
          <View style={styles.bankNameRow}>
            <Text style={styles.bankName}>{bank.bankName}</Text>
            {isPrimary && (
              <View style={styles.primaryChip}>
                <Text style={styles.primaryChipText}>Primary</Text>
              </View>
            )}
          </View>
          <Text style={styles.bankDetail}>A/c No: {bank.accountNumber}</Text>
          <Text style={styles.bankDetail}>IFSC: {bank.ifscCode}</Text>
          {bank.upiId && (
            <Text style={styles.bankDetail}>UPI: {bank.upiId}</Text>
          )}
        </View>
      </View>
      <View style={styles.bankActions}>
        {!isPrimary && (
          <TouchableOpacity
            style={styles.bankActionBtn}
            onPress={() => makePrimaryBank(bank.id)}
          >
            <Text style={styles.bankActionText}>Make Primary</Text>
          </TouchableOpacity>
        )}
        {!isPrimary && (
          <TouchableOpacity onPress={() => deleteBank(bank.id)}>
            <MaterialIcons name="delete-outline" size={22} color="#D32F2F" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  // 5. UPI Item (Paytm Style)
  const UpiItem = ({ upi, isPrimary }: { upi: string; isPrimary: boolean }) => (
    <View style={styles.upiItem}>
      <View style={styles.upiItemLeft}>
        <View style={styles.upiIconWrapper}>
          <MaterialIcons name="payment" size={22} color="#002970" />
        </View>
        <View style={styles.upiInfo}>
          <Text style={styles.upiText}>{upi}</Text>
          {isPrimary && (
            <View style={styles.primaryChip}>
              <Text style={styles.primaryChipText}>Primary</Text>
            </View>
          )}
        </View>
      </View>
      {!isPrimary && (
        <TouchableOpacity onPress={() => deleteUpi(upi)}>
          <MaterialIcons name="delete-outline" size={22} color="#D32F2F" />
        </TouchableOpacity>
      )}
    </View>
  );

  // --- MODAL WRAPPER ---
  const ModalWrapper = ({
    visible,
    onClose,
    title,
    children,
  }: {
    visible: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose} style={styles.modalClose}>
              <MaterialIcons name="close" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{title}</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView
            style={styles.modalBody}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  // --- MODAL CONTENTS ---

  // 1. EDIT PROFILE MODAL (Fully Dynamic + Fixed TS Error)
  const ProfileModalContent = () => (
    <View style={styles.modalForm}>
      <TouchableOpacity
        onPress={handleImageOptions}
        style={styles.profileModalImageContainer}
      >
        <View style={styles.profileModalImageWrapper}>
          {user?.profilePhotoUri ? (
            <Image
              source={{ uri: user.profilePhotoUri }}
              style={styles.profileModalImage}
            />
          ) : (
            <View style={styles.profileModalPlaceholder}>
              <MaterialIcons name="person" size={40} color="#fff" />
            </View>
          )}
          <View style={styles.profileModalEditBadge}>
            <MaterialIcons name="camera-alt" size={16} color="#fff" />
          </View>
        </View>
        <Text style={styles.profileModalImageText}>Tap to change photo</Text>
      </TouchableOpacity>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Full Name</Text>
        <TextInput
          style={styles.input}
          value={editName}
          onChangeText={setEditName}
          placeholder="Enter your full name"
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Mobile Number</Text>
        <TextInput
          style={styles.input}
          value={editMobile}
          onChangeText={setEditMobile}
          placeholder="Enter mobile number"
          keyboardType="phone-pad"
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Email Address</Text>
        <TextInput
          style={styles.input}
          value={editEmail}
          onChangeText={setEditEmail}
          placeholder="Enter email address"
          keyboardType="email-address"
        />
      </View>
      <View style={styles.row}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.inputLabel}>Date of Birth</Text>
          <TextInput
            style={styles.input}
            value={editDob}
            onChangeText={setEditDob}
            placeholder="DD/MM/YYYY"
          />
        </View>
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.inputLabel}>Gender</Text>
          <TextInput
            style={styles.input}
            value={editGender}
            onChangeText={setEditGender}
            placeholder="Male/Female/Other"
          />
        </View>
      </View>
      <TouchableOpacity style={styles.saveBtn} onPress={saveProfile}>
        <Text style={styles.saveBtnText}>Save Profile</Text>
      </TouchableOpacity>
    </View>
  );

  // 2. BANK MODAL (Fully Dynamic)
  const BankModalContent = () => (
    <View style={styles.modalForm}>
      <View style={styles.bankListSection}>
        {banks.map((bank) => (
          <BankCard key={bank.id} bank={bank} isPrimary={bank.isPrimary} />
        ))}
      </View>
      <View style={styles.divider} />
      <Text style={styles.addSectionTitle}>Add New Bank Account</Text>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Bank Name</Text>
        <TextInput
          style={styles.input}
          value={newBankName}
          onChangeText={setNewBankName}
          placeholder="Enter bank name"
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Account Number</Text>
        <TextInput
          style={styles.input}
          value={newAccount}
          onChangeText={setNewAccount}
          placeholder="Enter account number"
          keyboardType="numeric"
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>IFSC Code</Text>
        <TextInput
          style={styles.input}
          value={newIfsc}
          onChangeText={setNewIfsc}
          placeholder="Enter IFSC code"
        />
      </View>
      <TouchableOpacity style={styles.saveBtn} onPress={addBank}>
        <Text style={styles.saveBtnText}>Add Bank Account</Text>
      </TouchableOpacity>
    </View>
  );

  // 3. UPI MODAL (Fully Dynamic)
  const UpiModalContent = () => (
    <View style={styles.modalForm}>
      <View style={styles.upiListSection}>
        {upiIds.map((item) => (
          <UpiItem key={item.id} upi={item.upi} isPrimary={item.isPrimary} />
        ))}
      </View>
      <View style={styles.divider} />
      <Text style={styles.addSectionTitle}>Add New UPI ID</Text>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>UPI ID</Text>
        <TextInput
          style={styles.input}
          value={newUpi}
          onChangeText={setNewUpi}
          placeholder="Enter UPI ID (e.g., name@upi)"
        />
      </View>
      <TouchableOpacity style={styles.saveBtn} onPress={addUpi}>
        <Text style={styles.saveBtnText}>Add UPI ID</Text>
      </TouchableOpacity>
    </View>
  );

  // 4. SECURITY MODAL
  const SecurityModalContent = () => (
    <View style={styles.modalForm}>
      <View style={styles.securityItem}>
        <View style={styles.securityItemLeft}>
          <Text style={styles.securityTitle}>Two-Factor Authentication</Text>
          <Text style={styles.securitySubtitle}>
            Add an extra layer of security
          </Text>
        </View>
        <Switch
          value={twoFactor}
          onValueChange={setTwoFactor}
          trackColor={{ false: "#ccc", true: "#00BAF2" }}
        />
      </View>
      <View style={styles.divider} />
      <View style={styles.securityItem}>
        <View style={styles.securityItemLeft}>
          <Text style={styles.securityTitle}>Biometric Login</Text>
          <Text style={styles.securitySubtitle}>
            Use fingerprint or face ID
          </Text>
        </View>
        <Switch
          value={biometric}
          onValueChange={setBiometric}
          trackColor={{ false: "#ccc", true: "#00BAF2" }}
        />
      </View>
      <View style={styles.divider} />
      <TouchableOpacity
        style={styles.securityActionBtn}
        onPress={() => router.push("/pocket-money")}
      >
        <Text style={styles.securityActionText}>Change UPI PIN</Text>
      </TouchableOpacity>
    </View>
  );

  // --- LOADING STATE ---
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <Text style={{ color: "#666" }}>Loading Profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // --- MAIN RENDER ---
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* --- HEADER (Paytm Style) --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* --- PROFILE CARD --- */}
        <ProfileCard />

        {/* --- BANK ACCOUNTS --- */}
        <SectionHeader title="Bank Accounts" />
        <View style={styles.listCard}>
          {banks.map((bank) => (
            <BankCard key={bank.id} bank={bank} isPrimary={bank.isPrimary} />
          ))}
          <TouchableOpacity
            style={styles.addMoreBtn}
            onPress={() => setBankModal(true)}
          >
            <MaterialIcons name="add" size={20} color="#00BAF2" />
            <Text style={styles.addMoreText}>Add Another Bank Account</Text>
          </TouchableOpacity>
        </View>

        {/* --- UPI IDs --- */}
        <SectionHeader title="UPI IDs" />
        <View style={styles.listCard}>
          {upiIds.map((item) => (
            <UpiItem key={item.id} upi={item.upi} isPrimary={item.isPrimary} />
          ))}
          <TouchableOpacity
            style={styles.addMoreBtn}
            onPress={() => setUpiModal(true)}
          >
            <MaterialIcons name="add" size={20} color="#00BAF2" />
            <Text style={styles.addMoreText}>Add Another UPI ID</Text>
          </TouchableOpacity>
        </View>

        {/* --- SECURITY --- */}
        <SectionHeader title="Security" />
        <View style={styles.listCard}>
          <ListItem
            icon="security"
            title="Security & Privacy"
            subtitle="Biometric, UPI PIN"
            onPress={() => setSecurityModal(true)}
          />
        </View>

        {/* --- KYC --- */}
        <SectionHeader title="KYC" />
        <View style={styles.listCard}>
          <View style={styles.kycCard}>
            <View style={styles.kycCardLeft}>
              <MaterialIcons name="verified-user" size={24} color="#14AE5C" />
              <View style={styles.kycCardInfo}>
                <Text style={styles.kycCardTitle}>KYC Verified</Text>
                <Text style={styles.kycCardSub}>
                  PAN: {panNumber} • Aadhaar: {aadhaarNumber}
                </Text>
              </View>
            </View>
            <TouchableOpacity>
              <Text style={styles.kycCardAction}>Update</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* --- APP SETTINGS --- */}
        <SectionHeader title="App Settings" />
        <View style={styles.listCard}>
          <ListItem
            icon="language"
            title="Language"
            subtitle={`Current: ${selectedLanguage}`}
            onPress={() =>
              Alert.alert(
                "Coming Soon",
                "Language selection will be added later.",
              )
            }
          />
          <View style={styles.listDivider} />
          <ListItem
            icon="info"
            title="App Version"
            subtitle={appVersion}
            showArrow={false}
          />
          <View style={styles.listDivider} />
          <ListItem
            icon="logout"
            title="Logout"
            subtitle="Logout from this device"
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
            isDestructive={true}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* --- MODALS --- */}
      <ModalWrapper
        visible={profileModal}
        onClose={() => setProfileModal(false)}
        title="Edit Profile"
      >
        <ProfileModalContent />
      </ModalWrapper>
      <ModalWrapper
        visible={bankModal}
        onClose={() => setBankModal(false)}
        title="Bank Accounts"
      >
        <BankModalContent />
      </ModalWrapper>
      <ModalWrapper
        visible={upiModal}
        onClose={() => setUpiModal(false)}
        title="UPI IDs"
      >
        <UpiModalContent />
      </ModalWrapper>
      <ModalWrapper
        visible={securityModal}
        onClose={() => setSecurityModal(false)}
        title="Security"
      >
        <SecurityModalContent />
      </ModalWrapper>
    </SafeAreaView>
  );
}

// ==========================================
// EXACT PAYTM UI STYLES
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#000" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },

  // --- PROFILE CARD ---
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  profileCardLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  profilePicWrapper: { position: "relative", marginRight: 16 },
  profilePic: { width: 60, height: 60, borderRadius: 30 },
  profilePicPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#002970",
    justifyContent: "center",
    alignItems: "center",
  },
  profileEditIcon: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: "#00BAF2",
    borderRadius: 12,
    padding: 4,
    borderWidth: 2,
    borderColor: "#FFF",
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18, fontWeight: "700", color: "#000" },
  profileMobile: { fontSize: 14, color: "#666", marginTop: 2 },
  profileUpi: { fontSize: 13, color: "#888", marginTop: 1 },

  // --- SECTION HEADER ---
  sectionHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
    marginTop: 8,
  },

  // --- LIST CARD ---
  listCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
    marginBottom: 16,
  },

  // --- LIST ITEM ---
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  listItemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  listIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  listTextContainer: { flex: 1 },
  listTitle: { fontSize: 15, fontWeight: "600", color: "#000" },
  destructiveTitle: { color: "#D32F2F" },
  listSubtitle: { fontSize: 13, color: "#888", marginTop: 2 },
  listItemRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  listDivider: { height: 1, backgroundColor: "#F0F0F0", marginHorizontal: 16 },

  // --- BANK CARD ---
  bankCard: { padding: 16, borderBottomWidth: 1, borderBottomColor: "#F0F0F0" },
  bankCardLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  bankIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E8F0FE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  bankInfo: { flex: 1 },
  bankNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  bankName: { fontSize: 15, fontWeight: "600", color: "#000" },
  primaryChip: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  primaryChipText: { fontSize: 10, color: "#2E7D32", fontWeight: "600" },
  bankDetail: { fontSize: 13, color: "#666", marginTop: 2 },
  bankActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 16,
  },
  bankActionBtn: {
    backgroundColor: "#E8F0FE",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  bankActionText: { fontSize: 12, color: "#002970", fontWeight: "600" },

  // --- UPI ITEM ---
  upiItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  upiItemLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  upiIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E8F0FE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  upiInfo: { flex: 1 },
  upiText: { fontSize: 15, fontWeight: "600", color: "#000" },

  // --- ADD MORE BUTTON ---
  addMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  addMoreText: {
    fontSize: 14,
    color: "#00BAF2",
    fontWeight: "500",
    marginLeft: 8,
  },

  // --- KYC CARD ---
  kycCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  kycCardLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  kycCardInfo: { marginLeft: 12, flex: 1 },
  kycCardTitle: { fontSize: 15, fontWeight: "600", color: "#000" },
  kycCardSub: { fontSize: 13, color: "#666", marginTop: 2 },
  kycCardAction: { fontSize: 14, color: "#002970", fontWeight: "600" },

  // --- MODAL ---
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: "60%",
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  modalClose: { padding: 4 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#000" },
  modalBody: { padding: 20 },
  modalForm: { gap: 16 },

  // --- INPUTS ---
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 14, fontWeight: "600", color: "#333" },
  input: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
    backgroundColor: "#F9F9F9",
  },
  row: { flexDirection: "row" },
  saveBtn: {
    backgroundColor: "#002970",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  // --- PROFILE MODAL IMAGE ---
  profileModalImageContainer: { alignItems: "center", marginBottom: 16 },
  profileModalImageWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    position: "relative",
    marginBottom: 8,
  },
  profileModalImage: { width: "100%", height: "100%", borderRadius: 50 },
  profileModalPlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: 50,
    backgroundColor: "#002970",
    justifyContent: "center",
    alignItems: "center",
  },
  profileModalEditBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#00BAF2",
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  profileModalImageText: { fontSize: 13, color: "#00BAF2", fontWeight: "500" },

  // --- BANK LIST SECTION ---
  bankListSection: { marginBottom: 8 },
  addSectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000",
    marginBottom: 12,
  },

  // --- UPI LIST SECTION ---
  upiListSection: { marginBottom: 8 },

  // --- SECURITY ---
  securityItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  securityItemLeft: { flex: 1, marginRight: 12 },
  securityTitle: { fontSize: 15, fontWeight: "600", color: "#000" },
  securitySubtitle: { fontSize: 13, color: "#666", marginTop: 2 },
  securityActionBtn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    alignItems: "center",
  },
  securityActionText: { fontSize: 15, fontWeight: "500", color: "#002970" },

  // --- DIVIDER ---
  divider: { height: 1, backgroundColor: "#F0F0F0", marginVertical: 8 },
});
