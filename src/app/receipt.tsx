import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Platform,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import ViewShot from "react-native-view-shot";
import { getMerchantInfo } from "../services/merchantService";
import { getTransactionById, Transaction } from "../storage/transactionStorage";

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

  // ✅ Generate random reference number
  const generateRefNo = () => {
    const randomNum = Math.floor(100000000000 + Math.random() * 900000000000);
    return randomNum.toString();
  };

  const refNo = useRef(generateRefNo()).current;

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

  // ✅ Fetch Merchant Logo dynamically
  const merchantInfo = getMerchantInfo(
    transaction.upiId || "",
    transaction.merchantName || "",
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F3F4F6" }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 50, paddingTop: 20 }}
      >
        <ViewShot
          ref={viewShotRef}
          options={{ format: "png", quality: 1.0 }}
          style={styles.viewShotWrapper}
        >
          {/* Split Backgrounds */}
          <View style={styles.bgTopBlue} />
          <View style={styles.bgBottomDarkBlue} />

          {/* Wrapper to ensure shadow doesn't leak onto colored edges */}
          <View style={styles.cardWrapper}>
            {/* White Receipt Card - Now WITH NO BORDER RADIUS */}
            <View style={styles.whiteCard}>
              {/* Top Scalloped Cutouts */}
              <View style={[styles.scallopRow, { top: -7 }]}>
                {[...Array(56)].map((_, i) => (
                  <View
                    key={`top-${i}`}
                    style={[
                      styles.scallopTop,
                      i === 0 && styles.scallopFirst,
                      i === 55 && styles.scallopLast,
                    ]}
                  />
                ))}
              </View>

              {/* Inner Content Container - This handles the rounded corners for text */}
              <View style={styles.cardContent}>
                {/* 1. PAYTM LOGO */}
                <View style={styles.logoRow}>
                  <Text style={styles.payText}>pay</Text>
                  <Text style={styles.tmText}>tm</Text>
                </View>

                {/* 2. STATUS & AMOUNT */}
                <Text style={styles.paymentSuccessText}>
                  Payment Successful
                </Text>
                <View style={styles.amountWrapper}>
                  <Text style={styles.currencySymbol}>₹</Text>
                  <Text style={styles.amountText}>{transaction.amount}</Text>

                  {/* 12-Point Star Green Badge */}
                  <View style={styles.badgeContainer}>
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

                <View style={styles.spacingLarge} />

                {/* 3. TO SECTION */}
                <Text style={styles.detailTitle}>
                  To: {transaction.merchantName}
                </Text>
                <View style={styles.subDetailRow}>
                  <Text style={styles.detailSub}>
                    {transaction.upiId || "ICICI Bank - 5468"}
                  </Text>
                  {merchantInfo?.logo && (
                    <Image
                      source={{ uri: merchantInfo.logo }}
                      style={styles.bankLogo}
                      resizeMode="contain"
                    />
                  )}
                </View>

                {/* 4. DIVIDER WITH SPEED TEXT */}
                <View style={styles.dividerRow}>
                  <View style={styles.dashedLine} />
                  <Text style={styles.speedText}>🚀 Paid in 2.82 Seconds</Text>
                  <View style={styles.dashedLine} />
                </View>

                {/* 5. FROM SECTION */}
                <Text style={styles.detailTitle}>
                  From: {transaction.payer}
                </Text>
                <View style={styles.subDetailRow}>
                  <Text style={styles.detailSub}>
                    {transaction.bank || "Yes Bank - 1096"}
                  </Text>
                  <Image
                    source={{
                      uri: "https://companieslogo.com/img/orig/UNIONBANK.NS-5bba728d.png?t=1720244494",
                    }}
                    style={styles.bankLogo}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.spacingSmall} />

                {/* 6. META INFO */}
                <Text style={styles.metaText}>
                  {transaction.date} | Ref. No: {refNo}
                </Text>

                {/* 7. FOOTER LOGOS */}
                <View style={styles.footerLogosRow}>
                  <Text style={styles.footerPaytm}>pay</Text>
                  <Text style={styles.footerPaytmLetters}>tm</Text>
                  <Text style={styles.footerPipe}>|</Text>

                  <View style={styles.poweredByContainer}>
                    <Text style={styles.poweredText}>Powered</Text>
                    <Text style={styles.poweredText}>by</Text>
                  </View>
                  <Text style={styles.upiText}>UPI</Text>

                  <Text style={styles.footerPipe}>|</Text>
                  <Text style={styles.yesBankCheck}>✓</Text>
                  <Text style={styles.yesBankText}>UNION BANK</Text>
                </View>
              </View>

              {/* Bottom Scalloped Cutouts */}
              <View style={[styles.scallopRow, { bottom: -7 }]}>
                {[...Array(56)].map((_, i) => (
                  <View
                    key={`bottom-${i}`}
                    style={[
                      styles.scallopBottom,
                      i === 0 && styles.scallopFirst,
                      i === 55 && styles.scallopLast,
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>
        </ViewShot>

        {/* 8. ACTION BUTTONS */}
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

  viewShotWrapper: {
    position: "relative",
    paddingVertical: 35,
    width: "100%",
  },

  bgTopBlue: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "42%",
    backgroundColor: "#00BAF2",
  },
  bgBottomDarkBlue: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "58%",
    backgroundColor: "#0B2558",
  },

  // Wrapper to contain the card and shadow safely
  cardWrapper: {
    marginHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderRadius: 8,
    backgroundColor: "transparent",
  },

  whiteCard: {
    backgroundColor: "#FFFFFF",
    // REMOVED BORDER RADIUS HERE TO ELIMINATE WHITE GAPS
    position: "relative",
    overflow: "visible",
  },
  cardContent: {
    paddingTop: 40,
    paddingBottom: 25,
    paddingHorizontal: 20,
    // APPLIED ROUNDED CORNERS HERE INSTEAD
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },

  // SCALLOPED EDGES - EXTENDED FURTHER
  scallopRow: {
    flexDirection: "row",
    position: "absolute",
    left: -16,
    right: -16,
    zIndex: 10,
  },
  scallopTop: {
    width: 9.5,
    height: 12,
    backgroundColor: "#00BAF2",
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
  },
  scallopBottom: {
    width: 9.5,
    height: 12,
    backgroundColor: "#0B2558",
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
  },
  scallopFirst: {
    marginLeft: 2.5,
  },
  scallopLast: {
    marginRight: 2.5,
  },

  logoRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  payText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0B2558",
    letterSpacing: -0.5,
  },
  tmText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#00BAF2",
    letterSpacing: -0.5,
  },

  paymentSuccessText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333333",
    textAlign: "center",
    marginBottom: 15,
  },
  amountWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  currencySymbol: {
    fontSize: 42,
    fontWeight: "700",
    color: "#111",
    marginRight: 2,
    paddingTop: 6,
  },
  amountText: {
    fontSize: 42,
    fontWeight: "700",
    color: "#111",
  },

  badgeContainer: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  badgeSquare: {
    position: "absolute",
    width: 24,
    height: 24,
    backgroundColor: "#2DC683",
    borderRadius: 6,
  },
  badgeTick: {
    color: "white",
    fontSize: 14,
    fontWeight: "800",
    zIndex: 1,
    paddingTop: 2,
  },

  spacingLarge: {
    height: 25,
  },
  spacingSmall: {
    height: 10,
  },

  detailTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111",
    textAlign: "center",
    letterSpacing: 0.3,
  },
  subDetailRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
  },
  detailSub: {
    fontSize: 13,
    color: "#555555",
    textAlign: "center",
    fontWeight: "400",
  },
  bankLogo: {
    width: 16,
    height: 16,
    marginLeft: 6,
    borderRadius: 8,
  },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 22,
    paddingHorizontal: 0,
  },
  dashedLine: {
    flex: 1,
    height: 0,
    borderTopWidth: 1,
    borderStyle: "dotted",
    borderColor: "#D1D5DB",
  },
  speedText: {
    marginHorizontal: 12,
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "500",
  },

  metaText: {
    textAlign: "center",
    fontSize: 12.5,
    color: "#888888",
    marginTop: 10,
    fontWeight: "400",
  },

  footerLogosRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  footerPaytm: {
    fontSize: 13,
    fontWeight: "800",
    color: "#4D4D4D",
  },
  footerPaytmLetters: {
    fontSize: 13,
    fontWeight: "800",
    color: "#00BAF2",
  },
  footerPipe: {
    fontSize: 18,
    color: "#D1D5DB",
    marginHorizontal: 8,
    fontWeight: "300",
    paddingBottom: 2,
  },
  poweredByContainer: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
    marginLeft: 4,
  },
  poweredText: {
    fontSize: 6.5,
    color: "#888888",
    lineHeight: 7.5,
    fontWeight: "400",
  },
  upiText: {
    fontSize: 14,
    fontWeight: "800",
    fontStyle: "italic",
    color: "#4D4D4D",
    marginLeft: 2,
  },
  yesBankCheck: {
    fontSize: 12,
    fontWeight: "800",
    color: "#4D4D4D",
    marginRight: 2,
  },
  yesBankText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4D4D4D",
    letterSpacing: 0.5,
  },

  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
    gap: 15,
  },
  actionBtn: {
    backgroundColor: "#FFFFFF",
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
