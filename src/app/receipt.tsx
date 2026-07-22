import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Platform,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import ViewShot from "react-native-view-shot";
import { getTransactionById, Transaction } from "../storage/transactionStorage";

// ✅ Helper to generate a beautiful, dynamic color from a string
const getColorFromString = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    "#FF6B6B",
    "#4ECDC4",
    "#45B7D1",
    "#96CEB4",
    "#FFEAA7",
    "#DDA0DD",
    "#98D8C8",
    "#F7DC6F",
    "#BB8FCE",
    "#85C1E9",
    "#F8C471",
    "#82E0AA",
    "#F1948A",
    "#85C1E9",
    "#D7BDE2",
  ];
  return colors[Math.abs(hash) % colors.length];
};

// ✅ Helper to get initials (e.g., "Priyanshu" -> "PR")
const getInitials = (name: string) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
};

export default function ReceiptScreen() {
  const router = useRouter();
  const { txnId } = useLocalSearchParams<{ txnId: string }>();

  const viewShotRef = useRef<any>(null);

  const [loading, setLoading] = useState(true);
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    const fetchTransaction = async () => {
      try {
        if (!txnId) {
          setError(true);
          setLoading(false);
          return;
        }

        const data = await getTransactionById(txnId);
        if (data) {
          setTransaction(data);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error("Error fetching receipt:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchTransaction();
  }, [txnId]);

  async function copyTxn() {
    if (!txnId) return;
    await Clipboard.setStringAsync(txnId);
    Alert.alert("Copied", "Transaction ID copied.");
  }

  const shareReceiptImage = async () => {
    if (!viewShotRef.current) return;
    setSharing(true);

    try {
      const uri = await viewShotRef.current.capture?.({
        format: "png",
        quality: 1.0,
        result: "tmpfile",
      });

      if (!uri) {
        Alert.alert("Error", "Could not capture receipt.");
        return;
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Share Receipt",
          UTI: "public.png",
        });
      } else {
        await Share.share(
          {
            url: Platform.OS === "ios" ? uri : `file://${uri}`,
            message: "Payment Receipt",
          },
          { dialogTitle: "Share Receipt" },
        );
      }
    } catch (error) {
      console.error("Share error:", error);
      Alert.alert("Error", "Could not share receipt.");
    } finally {
      setSharing(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#00BAF2" />
        <Text style={styles.loadingText}>Loading receipt...</Text>
      </View>
    );
  }

  if (error || !transaction) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Transaction Not Found</Text>
        <Text style={styles.errorSub}>
          The receipt for this transaction could not be loaded.
        </Text>
        <TouchableOpacity
          style={styles.errorHomeBtn}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.errorHomeText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ✅ Generate dynamic avatars
  const merchantColor = getColorFromString(
    transaction.merchantName || "Merchant",
  );
  const payerColor = getColorFromString(transaction.payer || "User");
  const merchantInitials = getInitials(transaction.merchantName || "Merchant");
  const payerInitials = getInitials(transaction.payer || "User");

  return (
    <View style={{ flex: 1, backgroundColor: "#F3F4F6" }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 50, paddingTop: 30 }}
      >
        <ViewShot
          ref={viewShotRef}
          options={{ format: "png", quality: 1.0 }}
          style={{ backgroundColor: "#FFFFFF" }}
        >
          {/* 1. PAYTM HEADER LOGO */}
          <View style={styles.headerLogoContainer}>
            <View style={styles.logoRow}>
              <Text style={styles.payText}>pay</Text>
              <Text style={styles.tmText}>tm</Text>
            </View>
            <Text style={styles.receiptHeaderText}>PAYMENT RECEIPT</Text>
          </View>

          {/* 2. TOP BLUE SUCCESS CARD */}
          <View style={styles.topBlueCard}>
            <Text style={styles.paymentSuccessText}>Payment Successful</Text>

            <View style={styles.amountWrapper}>
              <Text style={styles.currencySymbol}>₹</Text>
              <Text style={styles.amountText}>{transaction.amount}</Text>

              <View style={styles.badgeContainer}>
                <View style={styles.badgeSquare1} />
                <View style={styles.badgeSquare2} />
                <Text style={styles.badgeTick}>✓</Text>
              </View>
            </View>

            <Text style={styles.amountInWords}>
              Rupees {transaction.amount} Only
            </Text>
            <Text style={styles.payToText}>
              "Pay To {transaction.merchantName?.toUpperCase()}"
            </Text>
          </View>

          <View style={styles.darkBlueBorder} />
          <View style={styles.lightBlueBorder} />

          {/* 3. WHITE RECEIPT CARD */}
          <View style={styles.whiteCard}>
            {/* To Section - with Dynamic Avatar */}
            <View style={styles.detailRow}>
              <View style={styles.detailTextCol}>
                <Text style={styles.labelNormal}>
                  To:{" "}
                  <Text style={styles.labelBold}>
                    {transaction.merchantName}
                  </Text>
                </Text>
                <Text style={styles.subText}>{transaction.upiId}</Text>
              </View>
              {/* ✅ FIXED: Dynamic, Colorful Avatar (NOT a QR code) */}
              <View
                style={[
                  styles.avatarCircle,
                  { backgroundColor: merchantColor },
                ]}
              >
                <Text style={styles.avatarText}>{merchantInitials}</Text>
              </View>
            </View>

            <View style={styles.dashedDivider} />

            {/* From Section - with Dynamic Avatar */}
            <View style={styles.detailRow}>
              <View style={styles.detailTextCol}>
                <Text style={styles.labelNormal}>
                  From:{" "}
                  <Text style={styles.labelBold}>{transaction.payer}</Text>
                </Text>
                <Text style={styles.subText}>{transaction.bank}</Text>
              </View>
              {/* ✅ FIXED: Dynamic, Colorful Avatar (NOT a QR code) */}
              <View
                style={[styles.avatarCircle, { backgroundColor: payerColor }]}
              >
                <Text style={styles.avatarText}>{payerInitials}</Text>
              </View>
            </View>

            <View style={styles.metaInfoContainer}>
              <Text style={styles.metaText}>
                UPI Ref ID: {transaction.txnId}
              </Text>
              <Text style={styles.metaText}>{transaction.date}</Text>
            </View>
          </View>

          {/* 4. ZIG ZAG RECEIPT BOTTOM */}
          <View style={styles.zigzagWrapper}>
            {[...Array(40)].map((_, i) => (
              <View key={i} style={styles.zigzagTriangle} />
            ))}
          </View>

          {/* 5. 100% SECURE PAYMENTS FOOTER */}
          <View style={styles.secureFooter}>
            <View style={styles.shieldIcon}>
              <Text style={styles.shieldTick}>✓</Text>
            </View>
            <Text style={styles.secureText}>100% SECURE PAYMENTS</Text>
          </View>

          {/* ✅ AESTHETIC SUBTITLE ON THE SHARED IMAGE */}
          <Text style={styles.sharedSubtitle}>
            DO NOT SHARE UPI PIN FOR THIS TRANSACTION
          </Text>
        </ViewShot>

        {/* 6. ACTION BUTTONS */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={styles.actionBtn} onPress={copyTxn}>
            <Text style={styles.actionBtnText}>Copy ID</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnOutline]}
            onPress={() => router.replace("/")}
          >
            <Text style={styles.actionBtnOutlineText}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: "#00BAF2", borderColor: "#00BAF2" },
            ]}
            onPress={shareReceiptImage}
            disabled={sharing}
          >
            <Text style={{ color: "white", fontWeight: "600", fontSize: 14 }}>
              {sharing ? "Sharing..." : "Share"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },

  headerLogoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  payText: {
    fontSize: 34,
    fontWeight: "900",
    color: "#002D62",
    letterSpacing: -1,
  },
  tmText: {
    fontSize: 34,
    fontWeight: "900",
    color: "#00BAF2",
    letterSpacing: -1,
  },
  receiptHeaderText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#333",
    letterSpacing: 0.5,
    marginTop: -4,
  },

  topBlueCard: {
    backgroundColor: "#DFF3FD",
    marginHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 30,
    paddingBottom: 24,
    alignItems: "center",
  },
  paymentSuccessText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  amountWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  currencySymbol: {
    fontSize: 40,
    fontWeight: "700",
    color: "#000",
    marginRight: 4,
  },
  amountText: {
    fontSize: 46,
    fontWeight: "700",
    color: "#000",
  },

  badgeContainer: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  badgeSquare1: {
    position: "absolute",
    width: 24,
    height: 24,
    backgroundColor: "#21C17A",
    borderRadius: 6,
  },
  badgeSquare2: {
    position: "absolute",
    width: 24,
    height: 24,
    backgroundColor: "#21C17A",
    borderRadius: 6,
    transform: [{ rotate: "45deg" }],
  },
  badgeTick: {
    color: "white",
    fontSize: 16,
    fontWeight: "900",
    zIndex: 1,
    marginTop: 2,
  },

  amountInWords: {
    fontSize: 14,
    color: "#666",
    marginBottom: 16,
  },
  payToText: {
    fontSize: 15,
    color: "#555",
  },

  darkBlueBorder: {
    height: 5,
    backgroundColor: "#002D62",
    marginHorizontal: 16,
  },
  lightBlueBorder: {
    height: 3,
    backgroundColor: "#5CB8E4",
    marginHorizontal: 16,
  },

  whiteCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  detailTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  labelNormal: {
    fontSize: 16,
    color: "#111",
    marginBottom: 6,
    lineHeight: 22,
  },
  labelBold: {
    fontWeight: "600",
  },
  subText: {
    fontSize: 13,
    color: "#555",
  },

  // ✅ FIXED: Dynamic Avatar Styles
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 4,
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  dashedDivider: {
    height: 1,
    width: "100%",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderStyle: "dashed",
    marginVertical: 20,
    borderRadius: 1,
  },
  metaInfoContainer: {
    marginTop: 20,
  },
  metaText: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 6,
  },

  zigzagWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
    height: 12,
    overflow: "hidden",
    backgroundColor: "transparent",
    marginHorizontal: 16,
  },
  zigzagTriangle: {
    width: 14,
    height: 14,
    backgroundColor: "#FFFFFF",
    transform: [{ rotate: "45deg" }],
    marginTop: -7,
    marginLeft: -1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },

  secureFooter: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 35,
  },
  shieldIcon: {
    width: 20,
    height: 24,
    borderWidth: 2,
    borderColor: "#0057FF",
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  shieldTick: {
    color: "#0057FF",
    fontSize: 12,
    fontWeight: "bold",
  },
  secureText: {
    color: "#002D62",
    fontSize: 13,
    fontWeight: "700",
  },

  // ✅ Subtitle Styles
  sharedSubtitle: {
    textAlign: "center",
    fontSize: 14,
    color: "#555",
    marginTop: 15,
    marginBottom: 10,
    fontStyle: "italic",
  },

  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 40,
    gap: 15,
  },
  actionBtn: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#CCC",
  },
  actionBtnText: {
    color: "#555",
    fontWeight: "600",
    fontSize: 14,
  },
  actionBtnOutline: {
    backgroundColor: "transparent",
  },
  actionBtnOutlineText: {
    color: "#555",
    fontWeight: "600",
    fontSize: 14,
  },

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#666",
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  errorSub: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  errorHomeBtn: {
    backgroundColor: "#00BAF2",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  errorHomeText: {
    color: "white",
    fontWeight: "700",
    fontSize: 16,
  },
});
