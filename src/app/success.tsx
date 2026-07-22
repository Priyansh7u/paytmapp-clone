import { FontAwesome, MaterialIcons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    Easing,
    Image,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ✅ IMPORT: Notification System
import { saveNotification } from "../storage/notificationStorage";

const { width } = Dimensions.get("window");

// ✅ Helper to generate random 12-digit reference number
const generateRefNumber = (): string => {
  let refNumber = "";
  for (let i = 0; i < 12; i++) {
    refNumber += Math.floor(Math.random() * 10).toString();
  }
  return refNumber;
};

// ✅ Helper to get current time in HH:MM format
const getCurrentTime = (): string => {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
};

// Helper to generate a fake receipt image file for sharing
const generateReceiptImage = async (params: any) => {
  const receiptHtml = `
    <html>
      <head><style>body { font-family: Arial; padding: 20px; }</style></head>
      <body>
        <h2>Paytm Receipt</h2>
        <p><b>Merchant:</b> ${params.merchantName}</p>
        <p><b>UPI ID:</b> ${params.upiId}</p>
        <p><b>Amount:</b> ₹${params.amount}</p>
        <p><b>Date:</b> ${params.date}</p>
        <p><b>Ref. No:</b> ${params.refNo}</p>
        <br/>
        <p><i>${params.shareMessage || "Payment sent payment has improved so much ! also they have started giving real gold coins ..."}</i></p>
      </body>
    </html>
  `;

  const fileUri = FileSystem.documentDirectory + "receipt.html";
  await FileSystem.writeAsStringAsync(fileUri, receiptHtml);
  return fileUri;
};

export default function SuccessScreen() {
  const router = useRouter();
  const [showProcessing, setShowProcessing] = useState(true);
  const [showTruecallerNotif, setShowTruecallerNotif] = useState(false);

  // ✅ Generate random 12-digit ref number once on component mount
  const [refNumber] = useState(() => generateRefNumber());

  // --- Animation Refs ---
  const tickScaleAnim = useRef(new Animated.Value(0)).current;
  const tickOpacityAnim = useRef(new Animated.Value(0)).current;

  // ✅ FIXED: Shared Animation value for perfect Sync
  const processingScale = useRef(new Animated.Value(1)).current;
  const processingOpacity = useRef(new Animated.Value(1)).current;

  // --- Truecaller Banner Animation ---
  const truecallerSlideAnim = useRef(new Animated.Value(-200)).current;
  const truecallerFadeAnim = useRef(new Animated.Value(0)).current;

  // --- Real-time Params ---
  const {
    merchantName,
    amount,
    upiId,
    txnId,
    bank,
    payer,
    status,
    date,
    remainingBalance,
  } = useLocalSearchParams<{
    merchantName: string;
    upiId: string;
    amount: string;
    txnId: string;
    bank: string;
    payer: string;
    status: string;
    date: string;
    remainingBalance: string;
  }>();

  const finalUpiId = upiId || "paytmqr@paytm";
  const finalTxnId =
    txnId && txnId !== "undefined" ? txnId : `PAYTM${Date.now()}`;
  const finalDate =
    date ||
    new Date().toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  const displayMerchantName = merchantName || "Paytm Merchant";
  const merchantInitial = displayMerchantName.charAt(0).toUpperCase();
  const notificationSaved = useRef(false);

  // --- 1. GREEN TICK ANIMATION ---
  useEffect(() => {
    if (!showProcessing) {
      Animated.parallel([
        Animated.spring(tickScaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 80,
          friction: 7,
        }),
        Animated.timing(tickOpacityAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [showProcessing]);

  // --- 2. ✅ FIXED: PERFECTLY SYNCED SPLASH ANIMATIONS ---
  useEffect(() => {
    if (showProcessing) {
      Animated.loop(
        Animated.parallel([
          // Smooth scale pulse (No harsh jitter)
          Animated.sequence([
            Animated.timing(processingScale, {
              toValue: 1.06,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(processingScale, {
              toValue: 1,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          // Smooth opacity pulse (No "blinking" effect)
          Animated.sequence([
            Animated.timing(processingOpacity, {
              toValue: 0.6,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(processingOpacity, {
              toValue: 1,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        ]),
      ).start();
    }
  }, [showProcessing]);

  // --- 3. PROCESSING SPLASH SCREEN + TRUECALLER TRIGGER ---
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowProcessing(false);

      // ✅ Show Truecaller notification immediately after processing finishes
      setTimeout(() => {
        setShowTruecallerNotif(true);
        Animated.parallel([
          Animated.spring(truecallerSlideAnim, {
            toValue: 0,
            useNativeDriver: true,
            tension: 80,
            friction: 10,
          }),
          Animated.timing(truecallerFadeAnim, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }),
        ]).start();

        // Auto-dismiss Truecaller banner after 4.5 seconds
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(truecallerSlideAnim, {
              toValue: -200,
              duration: 350,
              useNativeDriver: true,
            }),
            Animated.timing(truecallerFadeAnim, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
            }),
          ]).start(() => setShowTruecallerNotif(false));
        }, 20000);
      }, 200);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // --- 4. SHARE RECEIPT FUNCTION ---
  const handleShare = async () => {
    try {
      const shareMessage =
        "Payment sent payment has improved so much ! also they have started giving real gold coins ...";
      const fileUri = await generateReceiptImage({
        merchantName: displayMerchantName,
        upiId: finalUpiId,
        amount,
        date: finalDate,
        refNo: refNumber,
        txnId: finalTxnId,
        shareMessage,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "text/html",
          dialogTitle: "Share Paytm Receipt",
        });
      } else {
        Alert.alert(
          "Sharing not available",
          "Your device does not support sharing.",
        );
      }
    } catch (error) {
      Alert.alert("Error", "Could not share receipt.");
      console.error(error);
    }
  };

  // --- 5. SAVE NOTIFICATION ---
  useEffect(() => {
    if (!showProcessing && !notificationSaved.current) {
      notificationSaved.current = true;
      saveNotification({
        title: "Payment Successful",
        message: `You paid ₹${amount || "0"} to ${displayMerchantName}`,
        type: "PAYMENT_SUCCESS",
      }).catch(console.error);
    }
  }, [showProcessing, amount, displayMerchantName]);

  // --- RENDER PROCESSING ---
  if (showProcessing) {
    return (
      <SafeAreaView style={styles.processingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.processingHeader}>
          <TouchableOpacity onPress={() => router.replace("/")}>
            <MaterialIcons name="arrow-back" size={28} color="#000" />
          </TouchableOpacity>
          <Image
            source={{
              uri: "https://i.ibb.co/hRkpptK4/images-removebg-preview.png",
            }}
            style={styles.paytmLogoHeader}
          />
          <View style={{ width: 28 }} />
        </View>

        <View style={styles.processingCard}>
          <View style={styles.processingMerchantRow}>
            <View style={styles.pmCircle}>
              <Text style={styles.pmText}>{merchantInitial || "PM"}</Text>
            </View>
            <View style={styles.merchantTextCol}>
              <Text style={styles.processingMerchantName}>
                {displayMerchantName}
              </Text>
              <Text style={styles.processingUpiId}>UPI ID : {finalUpiId}</Text>
            </View>
          </View>

          {/* ✅ FIXED: Perfectly synced Amount using the shared animations */}
          <Animated.Text
            style={[
              styles.processingAmount,
              {
                opacity: processingOpacity,
                transform: [{ scale: processingScale }],
              },
            ]}
          >
            ₹{amount || "50"}
          </Animated.Text>

          {/* ✅ FIXED: Perfectly synced Status Text using the exact same shared animations */}
          <Animated.Text
            style={[
              styles.processingStatus,
              {
                opacity: processingOpacity,
                transform: [{ scale: processingScale }],
              },
            ]}
          >
            PROCESSING PAYMENT
          </Animated.Text>
        </View>
        <View style={styles.processingFooter}>
          <Text style={styles.poweredText}>Paytm</Text>
          <Text style={styles.poweredSmall}> | Powered by </Text>
          <Text style={styles.upiBold}>UPI</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ✅ Main Success UI with Truecaller Overlay
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2FAFF" />

      {/* ✅ EXACT TRUECALLER NOTIFICATION OVERLAY WITH PERFECT SLIDE */}
      {showTruecallerNotif && (
        <Animated.View
          style={[
            styles.truecallerContainer,
            {
              transform: [{ translateY: truecallerSlideAnim }],
              opacity: truecallerFadeAnim,
            },
          ]}
          pointerEvents="box-none"
        >
          {/* Blue Header - Perfectly Aligned */}
          <View style={styles.truecallerHeader}>
            <Image
              source={{
                uri: "#",
              }}
              style={styles.truecallerImageLogo}
            />

            <Text style={styles.truecallerTimestamp}>
              SMS • {getCurrentTime()}
            </Text>

            <TouchableOpacity
              style={styles.truecallerCloseBtn}
              onPress={() => {
                // Manually close instantly with animation
                Animated.parallel([
                  Animated.timing(truecallerSlideAnim, {
                    toValue: -200,
                    duration: 300,
                    useNativeDriver: true,
                  }),
                  Animated.timing(truecallerFadeAnim, {
                    toValue: 0,
                    duration: 300,
                    useNativeDriver: true,
                  }),
                ]).start(() => setShowTruecallerNotif(false));
              }}
            >
              <MaterialIcons name="close" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* White Body */}
          <View style={styles.truecallerBody}>
            {/* Bank Row (You put your URL logo here) */}
            <View style={styles.tcRow}>
              <Image
                source={{
                  uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTQASHyp9fPnRYB1mhY2fOn3Rsks9vJj2ch5T3H-zu8w&s=10",
                }}
                style={styles.tcBankLogo}
              />
              <Text style={styles.tcBankName}>
                {bank || "Union Bank of India"} - XXXX2354
              </Text>
            </View>

            {/* Red Deduction Amount */}
            <View style={styles.tcAmountRow}>
              <Text style={styles.tcMinus}>- </Text>
              <Text style={styles.tcAmount}>₹{amount || "555"}</Text>
            </View>

            {/* UPI Message */}
            <Text style={styles.tcMessage}>
              UPI transfer to {displayMerchantName} from{" "}
              {bank || "Union Bank of India"} - XXXX2354
            </Text>

            {/* Bottom Buttons */}
            <View style={styles.tcActionRow}>
              <TouchableOpacity
                style={styles.tcActionBtn}
                onPress={() => {
                  // Close the notification and mark as read
                  Animated.parallel([
                    Animated.timing(truecallerSlideAnim, {
                      toValue: -200,
                      duration: 300,
                      useNativeDriver: true,
                    }),
                    Animated.timing(truecallerFadeAnim, {
                      toValue: 0,
                      duration: 300,
                      useNativeDriver: true,
                    }),
                  ]).start(() => setShowTruecallerNotif(false));
                }}
              >
                <Text style={styles.tcActionText}>Mark as read</Text>
              </TouchableOpacity>

              <View style={styles.tcDivider} />

              {/* ✅ FIXED: View Profile Router */}
              <TouchableOpacity
                style={styles.tcActionBtn}
                onPress={() => {
                  // Close notification, then open the receipt/profile page
                  setShowTruecallerNotif(false);
                  router.push({
                    pathname: "/resist",
                    params: {
                      txnId: finalTxnId,
                      merchantName: displayMerchantName,
                      upiId: finalUpiId,
                      amount: amount || "0",
                      bank: bank || "State Bank of India",
                      payer: payer || "Priyanshu",
                      remainingBalance: remainingBalance || "0",
                      status: status || "SUCCESS",
                      date: finalDate,
                    },
                  });
                }}
              >
                <Text style={styles.tcActionText}>View profile</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      )}

      <View style={styles.topSection}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.replace("/")}>
            <MaterialIcons name="arrow-back" size={28} color="#000" />
          </TouchableOpacity>
          <Image
            source={{
              uri: "https://i.ibb.co/hRkpptK4/images-removebg-preview.png",
            }}
            style={styles.paytmLogoHeader}
          />
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/receipt",
                params: {
                  txnId: finalTxnId,
                  merchantName: displayMerchantName,
                  upiId: finalUpiId,
                  amount: amount || "0",
                  bank: bank || "State Bank of India",
                  payer: payer || "Priyanshu",
                  remainingBalance: remainingBalance || "0",
                  status: status || "SUCCESS",
                  date: finalDate,
                },
              })
            }
          >
            <MaterialIcons name="more-vert" size={28} color="#000" />
          </TouchableOpacity>
        </View>

        <Text style={styles.merchantName}>{displayMerchantName}</Text>
        <Text style={styles.upiIdText}>UPI ID: {finalUpiId}</Text>

        <View style={styles.amountRow}>
          <Text style={styles.amount}>₹{amount || "50"}</Text>
          <Animated.View
            style={[
              styles.greenTickBadge,
              {
                transform: [{ scale: tickScaleAnim }],
                opacity: tickOpacityAnim,
              },
            ]}
          >
            <MaterialIcons name="check" size={20} color="#FFFFFF" />
          </Animated.View>
        </View>

        <View style={styles.dateRow}>
          <Text style={styles.dateText}>{finalDate}</Text>
        </View>

        <View style={styles.refRow}>
          <Text style={styles.refText}>Ref. No: {refNumber}</Text>
          <TouchableOpacity style={styles.copyIconWrapper}>
            <MaterialIcons name="content-copy" size={15} color="#444" />
          </TouchableOpacity>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.replace("/receipt")}
          >
            <Text style={styles.actionBtnText}>Check Balance</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.replace("/payment")}
          >
            <Text style={styles.actionBtnText}>Pay again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <FontAwesome name="whatsapp" size={16} color="#FFFFFF" />
            <Text style={styles.shareText}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.cyanStripe} />
      <View style={styles.darkBlueStripe} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scratchScrollPadding}
          snapToInterval={width * 0.88 + 12}
          decelerationRate="fast"
        >
          <View style={styles.scratchCardMain}>
            <View style={styles.congratsTab}>
              <Text style={styles.congratsText}>Congratulations</Text>
            </View>
            <View style={styles.scratchCardContent}>
              <Text style={styles.scratchText}>SCRATCH &</Text>
              <Text style={styles.winText}>WIN</Text>
            </View>
            <View style={styles.scratchCardNav}>
              <View style={styles.scratchNavItem}>
                <MaterialIcons name="home" size={20} color="#fff" />
                <Text style={styles.scratchNavText}>Home</Text>
              </View>
              <View style={styles.scratchNavItem}>
                <MaterialIcons name="qr-code-scanner" size={20} color="#fff" />
                <Text style={styles.scratchNavText}>Scan</Text>
              </View>
              <View style={styles.scratchNavItem}>
                <MaterialIcons name="payments" size={20} color="#fff" />
                <Text style={styles.scratchNavText}>Cashback</Text>
              </View>
              <View style={styles.scratchNavItem}>
                <MaterialIcons
                  name="account-balance-wallet"
                  size={20}
                  color="#fff"
                />
                <Text style={styles.scratchNavText}>Passbook</Text>
              </View>
            </View>
          </View>

          <View style={styles.scratchCardGold}>
            <View style={styles.goldGlow}>
              <View style={styles.goldCardInnerContent}>
                <MaterialIcons name="card-giftcard" size={56} color="#FFE600" />
                <Text style={styles.goldCardTitle}>CASHBACK WON!</Text>
                <Text style={styles.goldCardSubText}>
                  Tap to scratch your card & reveal your surprise reward
                </Text>
                <TouchableOpacity style={styles.goldCardBtn}>
                  <Text style={styles.goldCardBtnText}>Scratch Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>

        <Text style={styles.recommendedTitle}>RECOMMENDED SERVICES</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.servicesScrollPadding}
        >
          <View style={styles.recItem}>
            <View style={styles.recIconWrapper}>
              <Image
                source={{
                  uri: "https://cdn.brandfetch.io/idtSZ9RVhI/w/400/h/400/theme/dark/icon.jpeg?c=1bxid64Mup7aczewSAYMX&t=1781738838198",
                }}
                style={styles.recIcon}
              />
            </View>
            <Text style={styles.recText}>Win ₹1Cr{"\n"}Daily*</Text>
          </View>
          <View style={styles.recItem}>
            <View style={styles.recIconWrapper}>
              <Image
                source={{
                  uri: "https://assetscdn1.paytm.com/images/catalog/view_item/852472/23837276406169.png",
                }}
                style={styles.recIcon}
              />
            </View>
            <Text style={styles.recText}>Movie{"\n"}Tickets</Text>
          </View>
          <View style={styles.recItem}>
            <View style={styles.recIconWrapper}>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/1048/1048313.png",
                }}
                style={styles.recIcon}
              />
            </View>
            <Text style={styles.recText}>Renew Car{"\n"}Insurance</Text>
          </View>
          <View style={styles.recItem}>
            <View style={styles.recIconWrapper}>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/4021/4021708.png",
                }}
                style={styles.recIcon}
              />
            </View>
            <Text style={styles.recText}>Credit{"\n"}Card Home</Text>
          </View>
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.adBannersScrollPadding}
          style={{ marginTop: 16 }}
        >
          {[1, 2].map((i) => (
            <Image
              key={i}
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRjjTCOFdOJ9kMlTOad9ZRmjEyGixd9jWq0zv1E8lvV-w&s=10",
              }}
              style={styles.adBannerImage}
            />
          ))}
        </ScrollView>

        <View style={styles.bigBannerContainer}>
          <Image
            source={{
              uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQWM3IKbfyhK2gMZM9xCeLp2lUrS2RAwovf-tsjp0UsLw&s=10",
            }}
            style={styles.bigBannerImage}
          />
        </View>
      </ScrollView>

      <View style={styles.floatingNavContainer}>
        <View style={styles.floatingNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.replace("/")}
          >
            <MaterialIcons name="home" size={24} color="#FFFFFF" />
            <Text style={styles.navText}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push("/qr")}
          >
            <MaterialIcons name="qr-code-scanner" size={24} color="#FFFFFF" />
            <Text style={styles.navText}>Scan</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push("/resist")}
          >
            <MaterialIcons name="payments" size={24} color="#FFFFFF" />
            <Text style={styles.navText}>Cashback</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push("/passbook-analytics")}
          >
            <MaterialIcons
              name="account-balance-wallet"
              size={24}
              color="#FFFFFF"
            />
            <Text style={styles.navText}>Passbook</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // === Existing Styles (UNCHANGED) ===
  processingContainer: { flex: 1, backgroundColor: "#FFFFFF" },
  processingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  paytmLogoHeader: { width: 85, height: 26, resizeMode: "contain" },
  processingCard: {
    backgroundColor: "#FDFBF5",
    marginHorizontal: 16,
    marginTop: 40,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    minHeight: 400,
  },
  processingMerchantRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
    width: "100%",
  },
  pmCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#EDEDFF",
    justifyContent: "center",
    alignItems: "center",
  },
  pmText: { fontSize: 24, color: "#A0A0D0", fontWeight: "600" },
  merchantTextCol: { marginLeft: 16, flexShrink: 1, justifyContent: "center" },
  processingMerchantName: { fontSize: 18, color: "#999", fontWeight: "500" },
  processingUpiId: { fontSize: 12, color: "#999", marginTop: 2 },
  processingAmount: {
    fontSize: 40,
    fontWeight: "400",
    color: "#333",
    marginBottom: 10,
  },
  processingStatus: {
    fontSize: 14,
    color: "#999",
    letterSpacing: 2,
    fontWeight: "600",
  },
  processingFooter: {
    position: "absolute",
    bottom: 40,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
  },
  poweredText: { fontSize: 16, fontWeight: "bold", color: "#555" },
  poweredSmall: { fontSize: 12, color: "#999" },
  upiBold: { fontSize: 14, fontWeight: "bold", color: "#002970" },

  container: { flex: 1, backgroundColor: "#FFFFFF" },
  topSection: { backgroundColor: "#F2FAFF", paddingBottom: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  merchantName: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "400",
    color: "#000",
    marginTop: 4,
  },
  upiIdText: { textAlign: "center", fontSize: 13, color: "#333", marginTop: 4 },
  amountRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 6,
  },
  amount: { fontSize: 36, fontWeight: "400", color: "#000", lineHeight: 44 },
  greenTickBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#21C17A",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
    color: "#444",
    textAlign: "center",
    fontWeight: "500",
  },
  refRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    marginBottom: 18,
  },
  refText: {
    fontSize: 13,
    color: "#666",
    textAlign: "center",
    flexShrink: 1,
    lineHeight: 18,
    fontWeight: "400",
  },
  copyIconWrapper: { marginLeft: 6, padding: 2 },
  actionRow: { flexDirection: "row", justifyContent: "center", gap: 10 },
  actionBtn: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  actionBtnText: { fontSize: 13, fontWeight: "500", color: "#000" },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1FAF38",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 24,
  },
  shareText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
    marginLeft: 6,
  },
  cyanStripe: { height: 4, backgroundColor: "#00BAF2" },
  darkBlueStripe: { height: 6, backgroundColor: "#002970" },
  scrollContent: { paddingBottom: 100 },
  scratchScrollPadding: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  scratchCardMain: {
    width: width * 0.85,
    height: 400,
    backgroundColor: "#1A2244",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#EAEAEA",
    justifyContent: "space-between",
  },
  congratsTab: {
    backgroundColor: "#FDF0D5",
    alignSelf: "center",
    paddingHorizontal: 30,
    paddingVertical: 8,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
  congratsText: { fontSize: 14, fontWeight: "bold", color: "#000" },
  scratchCardContent: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  scratchText: {
    fontSize: 32,
    fontWeight: "800",
    color: "#FFC0CB",
    letterSpacing: 1,
  },
  winText: {
    fontSize: 65,
    fontWeight: "900",
    color: "#E0F7FA",
    letterSpacing: 2,
    marginTop: -10,
  },
  scratchCardNav: {
    flexDirection: "row",
    backgroundColor: "#0B163B",
    paddingVertical: 12,
    justifyContent: "space-evenly",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  scratchNavItem: { alignItems: "center" },
  scratchNavText: { color: "#fff", fontSize: 10, marginTop: 4 },
  scratchCardGold: {
    width: width * 0.85,
    height: 400,
    backgroundColor: "#C5A059",
    borderRadius: 20,
    overflow: "hidden",
  },
  goldGlow: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    margin: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  goldCardInnerContent: { alignItems: "center", padding: 20 },
  goldCardTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 16,
    letterSpacing: 1,
  },
  goldCardSubText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#FFF",
    textAlign: "center",
    marginTop: 10,
    lineHeight: 18,
  },
  goldCardBtn: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginTop: 20,
  },
  goldCardBtnText: { fontSize: 14, fontWeight: "bold", color: "#C5A059" },
  recommendedTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#444",
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  servicesScrollPadding: { paddingHorizontal: 16, gap: 16, paddingBottom: 10 },
  recItem: { width: 70, alignItems: "center" },
  recIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F5F7FA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E8E8E8",
  },
  recIcon: { width: 28, height: 28, resizeMode: "contain" },
  recText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#333",
    textAlign: "center",
    lineHeight: 14,
  },
  adBannersScrollPadding: { paddingHorizontal: 16, gap: 12 },
  adBannerImage: {
    width: width * 0.7,
    height: 100,
    borderRadius: 12,
    resizeMode: "cover",
  },
  bigBannerContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: "hidden",
    height: 140,
  },
  bigBannerImage: { width: "100%", height: "100%", resizeMode: "cover" },
  floatingNavContainer: {
    position: "absolute",
    bottom: 20,
    width: "100%",
    alignItems: "center",
  },
  floatingNav: {
    backgroundColor: "#002970",
    width: "90%",
    borderRadius: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 24,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  navItem: { alignItems: "center", justifyContent: "center" },
  navText: { fontSize: 10, color: "#FFFFFF", marginTop: 4, fontWeight: "500" },

  // === 🆕 PERFECTLY ALIGNED TRUECALLER STYLES ===
  truecallerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    margin: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  truecallerHeader: {
    backgroundColor: "#1A8CFF",
    flexDirection: "row",
    justifyContent: "center", // ✅ Keeps SMS Time perfectly centered
    alignItems: "center",
    paddingVertical: 10,
    position: "relative", // ✅ Allows the logo and 'X' button to be absolute
  },
  truecallerImageLogo: {
    width: 80,
    height: 16, // Reduced height to match SMS font size
    resizeMode: "contain",
    position: "absolute", // Pulls it out of the flex flow
    left: 12, // Distance from left edge
    top: 10, // Aligned exactly to the center vertically
  },
  truecallerTimestamp: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "400",
    paddingTop: 1, // Tiny nudge to perfectly align with logo
  },
  truecallerCloseBtn: {
    position: "absolute",
    right: 12, // Distance from right edge
    top: 8, // Aligned perfectly to the center vertically
    padding: 4, // Adds slightly larger tap area
  },
  truecallerBody: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: "#FFFFFF",
  },
  tcRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  tcBankLogo: {
    width: 18,
    height: 18,
    resizeMode: "contain",
    marginRight: 8,
  },
  tcBankName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1A1A1A",
    paddingTop: 2,
  },
  tcAmountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 2,
  },
  tcMinus: {
    fontSize: 18,
    fontWeight: "600",
    color: "#D32F2F",
    paddingTop: 2,
  },
  tcAmount: {
    fontSize: 24,
    fontWeight: "700",
    color: "#D32F2F",
  },
  tcMessage: {
    fontSize: 14,
    fontWeight: "400",
    color: "#444444",
    lineHeight: 20,
    marginBottom: 16,
  },
  tcActionRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
  },
  tcActionBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tcActionText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#4A6FA5",
  },
  tcDivider: {
    width: 1,
    backgroundColor: "#E5E5E5",
  },
});
