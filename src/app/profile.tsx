import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
    Image,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Image Links
const profilePicUrl =
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQkRAukH2cv5qcVXU-qWcwk5lrbH7LNm5SiGKRe-TpScw&s=10";
const qrCodeUrl =
  "https://i.ibb.co/Sw8XdF8K/5291958c9fc5469ba2cf5dcf07edbfe3.webp"; // Replace with your QR link
const paytmLogoUrl = "https://i.ibb.co/hRkpptK4/images-removebg-preview.png";
const unionBankLogoUrl =
  "https://companieslogo.com/img/orig/UNIONBANK.NS-5bba728d.png?t=1720244494";

export default function ProfileScreen() {
  const handleClose = () => router.back();

  // --- SHARE FUNCTIONALITY ---
  const handleShare = async () => {
    try {
      await Share.share({
        message: "Here is my UPI QR code to make a payment.",
        // If you want to share a specific URL or the QR link, uncomment the line below:
        // url: qrCodeUrl,
      });
    } catch (error: any) {
      console.log("Error sharing:", error.message);
    }
  };

  // --- UI COMPONENT FOR MENU ITEMS ---
  const MenuItem = ({
    icon,
    iconFamily = "MaterialIcons",
    title,
    subtitle,
    isNew = false,
    onPress,
  }: {
    icon: any;
    iconFamily?: "MaterialIcons" | "Ionicons" | "FontAwesome5";
    title: string;
    subtitle: string;
    isNew?: boolean;
    onPress?: () => void;
  }) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.6}
    >
      <View style={styles.menuItemLeft}>
        <View style={styles.iconWrapper}>
          {iconFamily === "MaterialIcons" ? (
            <MaterialIcons name={icon} size={24} color="#000" />
          ) : null}
          {iconFamily === "Ionicons" ? (
            <Ionicons name={icon} size={24} color="#000" />
          ) : null}
          {iconFamily === "FontAwesome5" ? (
            <FontAwesome5 name={icon} size={20} color="#000" />
          ) : null}
        </View>

        <View style={styles.menuTextContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.menuTitle}>{title}</Text>
            {isNew ? (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>New</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.menuSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#C0C0C0" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F6FA" />

      {/* --- 1. TOP HEADER --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          {/* HOW TO FIX YOUR HEADER LOGO:
            If you uploaded a local image into your project (e.g., inside an 'assets' folder), 
            you CANNOT use 'uri'. You must use 'require'. 
            
            Delete the <Image> tag below and replace it with this:
            <Image source={require('./assets/your-logo-name.png')} style={styles.paytmLogo} resizeMode="contain" />
          */}
          <Image
            source={{ uri: paytmLogoUrl }}
            style={styles.paytmLogo}
            resizeMode="contain"
          />

          <Text style={styles.acceptedHere}>Accepted Here</Text>
        </View>
        <View style={styles.spacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* --- 2. PROFILE & QR CARD --- */}
        <View style={styles.qrCard}>
          {/* Profile Section */}
          <View style={styles.profileSection}>
            <Image source={{ uri: profilePicUrl }} style={styles.profilePic} />
            <View style={styles.profileInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.profileName}>Priyanshu</Text>
                <MaterialIcons
                  name="verified"
                  size={16}
                  color="#00BAF2"
                  style={styles.verifiedIcon}
                />
              </View>
              <View style={styles.upiRow}>
                <Text style={styles.upiId}>UPI ID: 9870379631@fam</Text>
                <MaterialIcons
                  name="content-copy"
                  size={14}
                  color="#666"
                  style={styles.copyIcon}
                />
              </View>
            </View>
          </View>

          {/* QR Code Section with Dual-Tone Border */}
          <View style={styles.qrBorderContainer}>
            <View style={styles.qrBorderTop} />
            <View style={styles.qrBorderBottom} />
            <View style={styles.qrInnerContainer}>
              <Image source={{ uri: qrCodeUrl }} style={styles.qrImage} />
            </View>
          </View>

          {/* Bank Info */}
          <View style={styles.bankInfoRow}>
            {/* Replaced Icon with Union Bank Logo */}
            <Image
              source={{ uri: unionBankLogoUrl }}
              style={styles.bankLogo}
              resizeMode="contain"
            />
            <Text style={styles.bankName}>Union Bank Of India - 3048</Text>
            <TouchableOpacity>
              <Text style={styles.changeBankText}>Change Bank</Text>
            </TouchableOpacity>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
              <Ionicons name="share-outline" size={20} color="#000" />
              <Text style={styles.actionText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="download-outline" size={20} color="#000" />
              <Text style={styles.actionText}>Add QR to Home</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* --- 3. PROMO BANNER --- */}
        <View style={styles.promoBanner}>
          <FontAwesome5 name="gift" size={24} color="#F5A623" />
          <Text style={styles.promoText}>Get 3% off on next purchase</Text>
          <TouchableOpacity style={styles.buyGoldBtn}>
            <Text style={styles.buyGoldText}>Update</Text>
          </TouchableOpacity>
        </View>

        {/* --- 4. SETTINGS HEADER --- */}
        <View style={styles.settingsHeader}>
          <Text style={styles.settingsTitle}>Settings</Text>
          <Ionicons name="search" size={22} color="#000" />
        </View>

        {/* --- 5. MENU LIST --- */}
        <View style={styles.menuContainer}>
          <MenuItem
            icon="account-balance-wallet"
            title="Pocket Money"
            subtitle="Your dependents can pay with UPI, fully under your control"
            isNew={true}
            onPress={() => router.push("/pocket-money")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="contrast"
            title="Appearance"
            subtitle="Experience Dark Mode (Beta) on select pages; stay tuned for more!"
            onPress={() => router.push("/appearance")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="settings"
            title="UPI & Payment Settings"
            subtitle="UPI PIN, Bank Accounts & More"
            onPress={() => router.push("/upi-settings")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="autorenew"
            title="Automatic Payments"
            subtitle="Manage all your UPI Automatic Payments"
            onPress={() => router.push("/automatic-payments")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="shopping-bag"
            title="Orders & Bookings"
            subtitle="Payments, Recharge, Travel & Others"
            onPress={() => router.push("/orders-bookings")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="person-outline"
            title="Profile"
            subtitle="Privacy, Notification & Language"
            onPress={() => router.push("/profile-settings")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="headset-mic"
            title="Help & Support"
            subtitle="Customer Support, Your Queries & FAQs"
            onPress={() => router.push("/help-support")}
          />
          <View style={styles.divider} />

          <MenuItem
            icon="people-outline"
            title="Refer & Win"
            subtitle="Invite your friend and Win Cashback upto ₹200"
            onPress={() => router.push("/refer-win")}
          />
        </View>
        {/* --- 6. SECURITY SHIELD --- */}
        <View style={styles.securityShieldCard}>
          <View style={styles.shieldLeft}>
            <MaterialIcons name="security" size={24} color="#00BAF2" />
            <View style={styles.shieldTextWrapper}>
              <Text style={styles.shieldTitle}>Paytm Security Shield</Text>
              <Text style={styles.shieldSubtitle}>Protect your account...</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.activateBtn}>
            <Text style={styles.activateText}>Activate</Text>
          </TouchableOpacity>
        </View>

        {/* --- 7. FOOTER LOGOS --- */}
        <View style={styles.footer}>
          <Image
            source={{ uri: paytmLogoUrl }}
            style={styles.footerPaytmLogo}
            resizeMode="contain"
          />
          <View style={styles.poweredByRow}>
            <Text style={styles.poweredByText}>Powered by</Text>
            <Image
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROL8NWJAxjnTyv9Cf-yW8RRCRDD9yoYbQdTnctEwvn7Q&s=10https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdab1YWwFac3eTIdxQDPvH745ke9bVPilGB32MzXk2lQ&s=10",
              }}
              style={styles.footerLogo}
              resizeMode="contain"
            />
            <Image
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS-UE-qeibjYj2WrpviJbHvJQ1PGMj0--lthIVTt_8-dA&s=10",
              }}
              style={styles.footerLogo}
              resizeMode="contain"
            />
            <Image
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR3_4lYqQRILoo6HLSOLLTgirMNKqsAJH66KeMrN9grow&s=10",
              }}
              style={styles.footerLogo}
              resizeMode="contain"
            />
            <Image
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7Ws2PS0581jGUsqtD2gttsN91HV-HL0tdRSjt7qtFuw&s=10",
              }}
              style={styles.footerLogo}
              resizeMode="contain"
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F4F7",
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#F0F4F7",
  },
  backBtn: {
    padding: 4,
  },
  headerCenter: {
    alignItems: "center",
  },
  paytmLogo: {
    width: 70,
    height: 24,
  },
  acceptedHere: {
    fontSize: 10,
    fontWeight: "600",
    color: "#000",
    marginTop: -2,
  },
  spacer: {
    width: 40,
  },

  // QR Card
  qrCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 16,
    marginTop: 10,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  profilePic: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E8F0FE",
  },
  profileInfo: {
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  profileName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  verifiedIcon: {
    marginLeft: 4,
  },
  upiRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  upiId: {
    fontSize: 12,
    color: "#666",
  },
  copyIcon: {
    marginLeft: 6,
  },

  // Dual Tone QR Border
  qrBorderContainer: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 16,
    overflow: "hidden",
    alignSelf: "center",
    position: "relative",
    padding: 6,
  },
  qrBorderTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: "50%",
    backgroundColor: "#00BAF2",
  },
  qrBorderBottom: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#002970",
  },
  qrInnerContainer: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    padding: 10,
  },
  qrImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },

  // Bank Info
  bankInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9F9F9",
    padding: 12,
    borderRadius: 12,
    marginTop: 20,
  },
  bankLogo: {
    width: 22,
    height: 22,
  },
  bankName: {
    fontSize: 13,
    color: "#333",
    marginLeft: 10,
    flex: 1,
    fontWeight: "500",
  },
  changeBankText: {
    fontSize: 13,
    color: "#002970",
    fontWeight: "600",
  },

  // Action Buttons
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 20,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#000",
    marginLeft: 6,
  },

  // Promo Banner
  promoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.05,
  },
  promoText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#000",
    flex: 1,
    marginLeft: 12,
  },
  buyGoldBtn: {
    backgroundColor: "#002970",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  buyGoldText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },

  // Settings Header
  settingsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 8,
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#000",
  },

  // Menu List
  menuContainer: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 20,
    paddingVertical: 4,
    elevation: 1,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 12,
  },
  iconWrapper: {
    width: 36,
    alignItems: "flex-start",
  },
  menuTextContainer: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000",
  },
  newBadge: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#000",
  },
  menuSubtitle: {
    fontSize: 12,
    color: "#777",
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: "#F0F0F0",
    marginLeft: 52,
  },

  // Security Shield
  securityShieldCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F4F8FB",
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E0E8F0",
  },
  shieldLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  shieldTextWrapper: {
    marginLeft: 12,
  },
  shieldTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#000",
  },
  shieldSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  activateBtn: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#00BAF2",
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  activateText: {
    color: "#002970",
    fontSize: 12,
    fontWeight: "700",
  },

  // Footer
  footer: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 20,
  },
  footerPaytmLogo: {
    width: 60,
    height: 20,
    marginBottom: 8,
    opacity: 0.8,
  },
  poweredByRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  poweredByText: {
    fontSize: 10,
    color: "#888",
    marginRight: 6,
  },
  footerLogo: {
    width: 30,
    height: 16,
    marginHorizontal: 4,
  },
});
