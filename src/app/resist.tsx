import { MaterialIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    Dimensions,
    Image,
    Linking,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Import storage to get user data and transaction data
import {
    getTransactionById,
    getTransactions,
    Transaction,
} from "../storage/transactionStorage";
import { getUser, User } from "../storage/userStorage";

const { width } = Dimensions.get("window");

// Bank logo mapping
const BANK_LOGOS: { [key: string]: string } = {
  "State Bank of India":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQT3Tk0eKEclhCBCgyhA932EPZs9C3vPVsP0KtixZtbIA&s=10",
  "Union BOI":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTQASHyp9fPnRYB1mhY2fOn3Rsks9vJj2ch5T3H-zu8w&s=10",
  "HDFC Bank":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS-UE-qeibjYj2WrpviJbHvJQ1PGMj0--lthIVTt_8-dA&s=10",
  "ICICI Bank":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7Ws2PS0581jGUsqtD2gttsN91HV-HL0tdRSjt7qtFuw&s=10",
  "Axis Bank":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRBGNf4IvYHOIHiC49ZQAr3ePyMtPXuynRwIGzeVONpdA&s=10",
  "Punjab National Bank":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR3_4lYqQRILoo6HLSOLLTgirMNKqsAJH66KeMrN9grow&s=10",
  "Bank of Baroda":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQfZDxz29iNt-wy52U8gD7OyBymcXiyQ8EBCVQYr48ZLg&s=10",
};

// UPI app logos
const UPI_APP_LOGOS: { [key: string]: string } = {
  PhonePe:
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUaGx80w4ExQsN4PyJBMIbAhHcW2sv9b2a-LElFGu_Aw&s=10",
  "Google Pay":
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQgESxf1uRDYIV913QUHg2V5ZQQEKsIdOr1X-ehSSrR2g&s=10.png",
  Paytm:
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRqY5rqOZ0G0FUGDTuiHKbQur54ifj-KDyC2-y2sLnswQ&s=10",
  BHIM: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_JyeO4kxOHXSh6P5UR1Zii2S7RGzEx_S2BEZ1ghlHNA&s=10",
};

// ==========================================
// 1. HELPER COMPONENTS
// ==========================================

const TagPill = ({ text, iconUri }: { text: string; iconUri?: string }) => (
  <View style={styles.tagPill}>
    {iconUri && <Image source={{ uri: iconUri }} style={styles.tagIcon} />}
    <Text style={styles.tagText}>{text}</Text>
  </View>
);

const OutlineButton = ({
  text,
  onPress,
  style,
}: {
  text: string;
  onPress?: () => void;
  style?: any;
}) => (
  <TouchableOpacity style={[styles.outlineBtn, style]} onPress={onPress}>
    <Text style={styles.outlineBtnText}>{text}</Text>
  </TouchableOpacity>
);

// ==========================================
// 2. MAIN RECEIPT COMPONENT
// ==========================================
export default function ResistScreen() {
  const params = useLocalSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ HELPER: Generates a purely random 12-digit UPI reference number
  const generate12DigitRefNo = () => {
    return Math.floor(100000000000 + Math.random() * 900000000000).toString();
  };
  const [upiRefNo] = useState(generate12DigitRefNo());

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      const userData = await getUser();
      setUser(userData);

      const txnId = params.txnId as string;
      if (txnId) {
        const txnData = await getTransactionById(txnId);
        if (txnData) {
          setTransaction(txnData);
        } else {
          const allTxns = await getTransactions();
          if (allTxns.length > 0) {
            setTransaction(allTxns[0]);
          }
        }
      } else {
        if (!params.merchantName || !params.amount) {
          const allTxns = await getTransactions();
          if (allTxns.length > 0) {
            setTransaction(allTxns[0]);
          }
        }
      }
    } catch (error) {
      console.error("Error loading resist data:", error);
    } finally {
      setLoading(false);
    }
  };

  // FINAL VALUES
  const finalAmount =
    (params.amount as string) || transaction?.amount?.toString() || "0";
  const finalMerchantName =
    (params.merchantName as string) || transaction?.merchantName || "Merchant";
  const finalMerchantUpiId =
    (params.upiId as string) || transaction?.upiId || "unknown@upi";
  const finalBank =
    (params.bank as string) ||
    transaction?.bank ||
    user?.defaultBank?.bankName ||
    "Union Bank of India";
  const finalDate =
    (params.date as string) || transaction?.date || new Date().toLocaleString();
  const finalPayer =
    (params.payer as string) || transaction?.payer || user?.name || "GOGOBHAIYA";
  const finalTxnId =
    (params.txnId as string) || transaction?.txnId || `TXN${Date.now()}`;

  const userUpiId = user?.upiId || "GOGOBHAIYA@paytm";
  const userProfilePhoto = user?.profilePhotoUri || null;

  // Get bank logo URL
  const getBankLogo = (bankName: string) => {
    for (const [key, url] of Object.entries(BANK_LOGOS)) {
      if (bankName.toLowerCase().includes(key.toLowerCase())) {
        return url;
      }
    }
    return "https://companieslogo.com/img/orig/UNIONBANK.NS-5bba728d.png?t=1720244494"; // default
  };

  // Get UPI app logo
  const getUpiAppLogo = (upiId: string) => {
    if (upiId.includes("@ybl") || upiId.includes("@phonepe")) {
      return UPI_APP_LOGOS["PhonePe"];
    }
    if (upiId.includes("@okicici") || upiId.includes("@icici")) {
      return UPI_APP_LOGOS["Google Pay"];
    }
    if (upiId.includes("@paytm")) {
      return UPI_APP_LOGOS["Paytm"];
    }
    return UPI_APP_LOGOS["BHIM"];
  };

  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopyRef = async () => {
    await Clipboard.setStringAsync(upiRefNo);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handlePayAgain = () => {
    router.push({
      pathname: "/payment",
      params: {
        merchantName: finalMerchantName,
        upiId: finalMerchantUpiId,
        amount: finalAmount,
        note: "Pay Again",
      },
    });
  };

  // ✅ SHARE BUTTON - Opens receipt.tsx
  const handleShare = () => {
    router.push({
      pathname: "/receipt",
      params: {
        txnId: finalTxnId,
      },
    });
  };

  // ✅ SPLIT PAYMENT ROUTER
  const handleSplitPayment = () => {
    router.push({
      pathname: "/appearance",
      params: {
        amount: finalAmount,
        merchantName: finalMerchantName,
        txnId: finalTxnId,
      },
    });
  };

  const handleViewLocation = () => {
    const randomLat = (28.6139 + (Math.random() - 0.5) * 0.05).toFixed(6);
    const randomLng = (77.209 + (Math.random() - 0.5) * 0.05).toFixed(6);
    const label = encodeURIComponent(finalMerchantName || "Merchant");
    const url = `https://www.google.com/maps/search/?api=1&query=${randomLat},${randomLng}&query_place_id=${label}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(
        `https://www.google.com/maps/place/${randomLat},${randomLng}`,
      );
    });
  };

  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  const getInitials = (name: string) => {
    if (!name || name === "Merchant") return "M";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // ✅ HELPER: Convert number to words (e.g., 2 -> "Two", 4 -> "Four")
  const numberToWords = (num: string | number) => {
    const n = Number(num);
    if (isNaN(n) || n < 0) return num.toString();
    const ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];
    const tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];

    if (n < 20) return ones[n];
    if (n < 100) {
      const t = Math.floor(n / 10);
      const o = n % 10;
      return tens[t] + (o > 0 ? " " + ones[o] : "");
    }
    // Fallback for any amount >= 100 (just in case)
    return num.toString();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <Text>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* --- TOP HEADER --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Paid Successfully</Text>
        <View style={styles.headerRightActions}>
          {/* ✅ SHARE BUTTON */}
          <TouchableOpacity onPress={handleShare}>
            <Text style={styles.headerActionText}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ marginLeft: 16 }}>
            <Text style={styles.headerActionText}>Help</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* --- MAIN WHITE CARD --- */}
        <View style={styles.mainCard}>
          {/* 1. AMOUNT SECTION */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionLabel}>Amount</Text>
            <View style={styles.amountRow}>
              <Text style={styles.amountText}>₹{finalAmount}</Text>

              {/* ✅ UPDATED: Exact Paytm 12-Point Star Green Badge (NO SHADOW) */}
              <View style={styles.successBadge}>
                <View
                  style={[
                    styles.badgeSquare,
                    { transform: [{ rotate: "0deg" }] },
                  ]}
                />
                <View
                  style={[
                    styles.badgeSquare,
                    { transform: [{ rotate: "30deg" }] },
                  ]}
                />
                <View
                  style={[
                    styles.badgeSquare,
                    { transform: [{ rotate: "60deg" }] },
                  ]}
                />
                <Text style={styles.badgeTick}>✓</Text>
              </View>
            </View>
            <Text style={styles.amountWords}>
              Rupees {numberToWords(finalAmount)} Only
            </Text>

            {/* Tags Row */}
            <View style={styles.tagRow}>
              <TagPill
                text="Add Tag"
                iconUri="https://i.ibb.co/dsYtMyXQ/image-removebg-preview.png"
              />
              <TouchableOpacity>
                <Text style={styles.editLabel}>Edit</Text>
              </TouchableOpacity>
            </View>

            {/* ✅ SPLIT PAYMENT */}
            <View style={styles.splitRow}>
              <OutlineButton
                text="Split this Payment"
                style={{ width: 170 }}
                onPress={handleSplitPayment}
              />
            </View>
          </View>

          {/* Separator Line */}
          <View style={styles.divider} />

          {/* 2. TO SECTION */}
          <View style={styles.sectionContainer}>
            <View style={styles.profileHeaderRow}>
              <View style={styles.profileTextContainer}>
                <Text style={styles.sectionLabel}>To</Text>
                <Text style={styles.profileName} numberOfLines={1}>
                  {finalMerchantName}
                </Text>
                <View style={styles.upiRow}>
                  <Text style={styles.upiText} numberOfLines={1}>
                    UPI ID: {finalMerchantUpiId}
                  </Text>
                </View>
                <View style={styles.upiRow}>
                  <Text style={styles.onText}>on </Text>
                  <Image
                    source={{ uri: getUpiAppLogo(finalMerchantUpiId) }}
                    style={styles.upiAppLogo}
                  />
                  <Text style={styles.upiText}>Paytm</Text>
                </View>
              </View>

              <View style={styles.merchantAvatarBox}>
                <Text style={styles.merchantAvatarText}>
                  {getInitials(finalMerchantName)}
                </Text>
              </View>
            </View>

            <View style={styles.actionRow}>
              <OutlineButton
                text="Pay Again"
                style={{ flex: 1, marginRight: 8 }}
                onPress={handlePayAgain}
              />
              <OutlineButton
                text="View History"
                style={{ flex: 1, marginLeft: 8 }}
                onPress={() => router.push("/history")}
              />
            </View>
          </View>

          <View style={styles.divider} />

          {/* 3. FROM SECTION */}
          <View style={styles.sectionContainer}>
            <View style={styles.profileHeaderRow}>
              <View style={styles.profileTextContainer}>
                <Text style={styles.sectionLabel}>From</Text>
                <Text style={styles.profileName} numberOfLines={1}>
                  {finalPayer}
                </Text>
                <View style={styles.upiRow}>
                  <Text style={styles.upiText} numberOfLines={1}>
                    UPI ID: {userUpiId}
                  </Text>
                </View>
                <View style={styles.bankRow}>
                  <Text style={styles.bankText} numberOfLines={1}>
                    {finalBank}
                  </Text>
                  <Image
                    source={{ uri: getBankLogo(finalBank) }}
                    style={styles.bankLogoSmall}
                  />
                </View>
              </View>

              <View style={styles.userAvatarBox}>
                {userProfilePhoto ? (
                  <Image
                    source={{ uri: userProfilePhoto }}
                    style={styles.userAvatarImage}
                  />
                ) : (
                  <Text style={styles.userAvatarText}>
                    {getInitials(finalPayer)}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.txnDetailsContainer}>
              <Text style={styles.txnDateText}>Paid at {finalDate}</Text>
              <View style={styles.txnIdRow}>
                {/* ✅ UPDATED: Shows purely 12-digit random number instead of TXN... */}
                <Text style={styles.txnIdText} numberOfLines={1}>
                  UPI Ref No: {upiRefNo}{" "}
                </Text>
                <TouchableOpacity onPress={handleCopyRef}>
                  <Text
                    style={[
                      styles.copyText,
                      copySuccess && { color: "#14AE5C" },
                    ]}
                  >
                    {copySuccess ? "Copied!" : "Copy"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* --- PAYTM POSTPAID BANNER --- */}
        <View style={styles.promoBanner}>
          <View style={styles.promoLeft}>
            <Image
              source={{
                uri: "https://cdn-icons-png.flaticon.com/512/8693/8693245.png",
              }}
              style={styles.promoLogo}
            />
            <View style={styles.promoTextWrap}>
              <Text style={styles.promoTitle}>Unlock Paytm</Text>
              <Text style={styles.promoTitle}>Postpaid today!</Text>
            </View>
            <TouchableOpacity style={styles.promoBtn}>
              <Text style={styles.promoBtnText}>Activate now →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.promoRight}>
            <Text style={styles.promoAmountTitle}>Get up to</Text>
            <Text style={styles.promoAmount}>₹60,000</Text>
            <Text style={styles.promoAmountTitle}>credit on UPI</Text>
          </View>
        </View>

        {/* --- VIEW PAYMENT LOCATION --- */}
        <TouchableOpacity
          style={styles.locationCard}
          onPress={handleViewLocation}
        >
          <MaterialIcons name="location-on" size={24} color="#1E2022" />
          <Text style={styles.locationText}>View Payment Location</Text>
          <MaterialIcons name="chevron-right" size={24} color="#7E8A97" />
        </TouchableOpacity>

        {/* --- FEEDBACK SECTION --- */}
        <View style={styles.feedbackCard}>
          <Text style={styles.feedbackText}>
            Did you find this page useful?
          </Text>
          <View style={styles.feedbackBtnRow}>
            <TouchableOpacity
              style={[
                styles.feedbackBtn,
                feedback === "up" && styles.feedbackBtnActive,
              ]}
              onPress={() => setFeedback("up")}
            >
              <Text style={{ fontSize: 18 }}>👍</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.feedbackBtn,
                feedback === "down" && styles.feedbackBtnActive,
              ]}
              onPress={() => setFeedback("down")}
            >
              <Text style={{ fontSize: 18 }}>👎</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ✅ PAYTM FOOTER */}
        <Text style={styles.poweredByText}>
          Powered by <Text style={{ fontWeight: "700" }}>Paytm</Text> |{" "}
          <Text style={{ fontWeight: "700" }}>UPI</Text>
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// 3. STYLES WITH PROPER ALIGNMENT
// ==========================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F2F5",
  },
  backBtn: {
    padding: 4,
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E2022",
  },
  headerRightActions: {
    flexDirection: "row",
    alignItems: "center",
    width: 80,
    justifyContent: "flex-end",
  },
  headerActionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4E9AF1",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },

  mainCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    marginTop: 16,
    overflow: "hidden",
  },
  sectionContainer: {
    padding: 16,
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 16,
  },

  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4E5D6C",
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 0,
  },
  amountText: {
    fontSize: 32,
    fontWeight: "700",
    color: "#000000",
    marginRight: 12,
    includeFontPadding: false,
  },

  // ✅ UPDATED: Exact Paytm 12-Point Star Green Badge (NO BLACK SHADOW)
  successBadge: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
    backgroundColor: "#FFFFFF", // Prevents dark shadow bleed
  },
  badgeSquare: {
    position: "absolute",
    width: 26,
    height: 26,
    backgroundColor: "#14AE5C",
    borderRadius: 6,
  },
  badgeTick: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
    zIndex: 1,
    paddingTop: 2,
    textAlign: "center",
  },

  amountWords: {
    fontSize: 14,
    fontWeight: "400",
    color: "#4E5D6C",
    marginTop: 2,
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 8,
  },
  tagPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tagIcon: {
    width: 16,
    height: 16,
    resizeMode: "contain",
    marginRight: 6,
  },
  tagText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#2E7D32",
  },
  editLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#002970",
    marginLeft: 4,
  },
  splitRow: {
    marginTop: 12,
  },

  profileHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  profileTextContainer: {
    flex: 1,
    paddingRight: 16,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1E2022",
    marginTop: 2,
    marginBottom: 2,
  },
  upiRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  upiText: {
    fontSize: 13,
    color: "#4E5D6C",
    fontWeight: "400",
  },
  onText: {
    fontSize: 13,
    color: "#4E5D6C",
  },
  upiAppLogo: {
    width: 16,
    height: 16,
    resizeMode: "contain",
    marginHorizontal: 4,
  },
  bankRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  bankText: {
    fontSize: 13,
    color: "#4E5D6C",
    fontWeight: "400",
    marginRight: 8,
  },
  bankLogoSmall: {
    width: 16,
    height: 16,
    resizeMode: "contain",
  },
  merchantAvatarBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFF3E0",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  merchantAvatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#E65100",
  },
  userAvatarBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFF8E1",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginTop: 4,
  },
  userAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    resizeMode: "cover",
  },
  userAvatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#F57F17",
  },
  actionRow: {
    flexDirection: "row",
    marginTop: 16,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: "#002970",
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#002970",
  },
  txnDetailsContainer: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 12,
  },
  txnDateText: {
    fontSize: 13,
    fontWeight: "400",
    color: "#4E5D6C",
  },
  txnIdRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  txnIdText: {
    fontSize: 13,
    fontWeight: "400",
    color: "#4E5D6C",
    flex: 1,
    marginRight: 12,
  },
  copyText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#002970",
  },

  promoBanner: {
    backgroundColor: "#F0FBFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E6F7FF",
    marginTop: 16,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  promoLeft: {
    flex: 1,
  },
  promoLogo: {
    width: 24,
    height: 24,
    resizeMode: "contain",
    marginBottom: 4,
  },
  promoTextWrap: {
    marginBottom: 8,
  },
  promoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E2022",
  },
  promoBtn: {
    backgroundColor: "#002970",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  promoBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  promoRight: {
    alignItems: "flex-end",
  },
  promoAmountTitle: {
    fontSize: 11,
    fontWeight: "500",
    color: "#4E5D6C",
  },
  promoAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#14AE5C",
    marginVertical: 2,
  },

  locationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: "#1E2022",
    marginLeft: 12,
  },

  feedbackCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  feedbackText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1E2022",
    flex: 1,
  },
  feedbackBtnRow: {
    flexDirection: "row",
    gap: 12,
  },
  feedbackBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F5F7FA",
    alignItems: "center",
    justifyContent: "center",
  },
  feedbackBtnActive: {
    backgroundColor: "#E6F7FF",
    borderColor: "#002970",
    borderWidth: 1,
  },

  poweredByText: {
    textAlign: "center",
    fontSize: 12,
    color: "#7E8A97",
    marginTop: 24,
    marginBottom: 12,
  },
});
