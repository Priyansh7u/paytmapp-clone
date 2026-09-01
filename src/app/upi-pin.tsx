import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    Easing,
    Image,
    Modal,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    Vibration,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// --- YOUR EXACT BACKEND LOGIC (STRICTLY UNTOUCHED) ---
import { getBalance, saveTransaction, updateBalance } from "../storage";

const { width } = Dimensions.get("window");

export default function UpiPinScreen() {
  const router = useRouter();
  const { merchantName, upiId, amount } = useLocalSearchParams<{
    merchantName: string;
    upiId: string;
    amount: string;
  }>();

  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);

  // --- UI STATES ---
  const [pinStatus, setPinStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  );
  const [showBiometric, setShowBiometric] = useState(false);

  // --- ANIMATION REFS ---
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // NOTE: Backend logic uses 6 digits. UI currently reflects 6 circles to match this.
  const CORRECT_PIN = "668466";

  const isProcessing = useRef(false);

  // --- FRONTEND: HANDLE DIGIT PRESS ---
  const handlePress = (digit: string) => {
    if (loading || pinStatus === "correct" || showBiometric) return;
    if (pin.length >= 6) return;

    setPin((prev) => prev + digit);
    setPinStatus("idle");
  };

  // --- FRONTEND: AUTO-VERIFY WHEN 6 DIGITS ENTERED ---
  useEffect(() => {
    if (pin.length === 6) {
      if (pin === CORRECT_PIN) {
        setPinStatus("correct");
        setTimeout(() => {
          setPinStatus("idle");
          startBiometricFlow();
        }, 600);
      } else {
        setPinStatus("incorrect");
        Vibration.vibrate(200);

        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 50,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -10,
            duration: 50,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 50,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -10,
            duration: 50,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 0,
            duration: 50,
            useNativeDriver: true,
          }),
        ]).start();

        setTimeout(() => {
          setPinStatus("idle");
          verifyPin(pin);
        }, 1500);
      }
    }
  }, [pin]);

  // --- BIOMETRIC FLOW ---
  const startBiometricFlow = () => {
    setShowBiometric(true);
    scaleAnim.setValue(0);
    pulseAnim.setValue(1);

    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 50,
      friction: 7,
    }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.9,
          duration: 400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    setTimeout(() => {
      pulseAnim.stopAnimation();
      setShowBiometric(false);
      verifyPin(pin);
    }, 2500);
  };

  // --- YOUR EXACT BACKEND ALGORITHM (STRICTLY UNTOUCHED) ---
  const verifyPin = async (enteredPin: string) => {
    if (isProcessing.current) return;
    isProcessing.current = true;

    if (enteredPin !== CORRECT_PIN) {
      if (pinStatus === "incorrect") {
        isProcessing.current = false;
        return;
      }

      const newAttempts = attempts + 1;
      setAttempts(newAttempts);

      if (newAttempts >= 3) {
        Alert.alert("UPI Locked", "You entered wrong PIN 3 times.");
        setPin("");
        isProcessing.current = false;
        return;
      }
      Alert.alert("Wrong PIN", `Attempts Left : ${3 - newAttempts}`);
      setPin("");
      isProcessing.current = false;
      return;
    }

    setLoading(true);

    try {
      const payAmount = Number(amount);
      const balance = await getBalance();

      if (balance < payAmount) {
        setLoading(false);
        Alert.alert("Payment Failed", "Insufficient Balance");
        setPin("");
        isProcessing.current = false;
        return;
      }

      const remainingBalance = balance - payAmount;
      await updateBalance(remainingBalance);

      const txnId = "TXN" + Date.now() + Math.floor(Math.random() * 100000);

      const transaction = {
        txnId,
        merchantName,
        upiId,
        amount: payAmount,
        status: "SUCCESS" as const,
        payer: "GOGOBHAIYA",
        bank: "Union Bank of India",
        remainingBalance,
        date: new Date().toLocaleString(),
      };

      await saveTransaction(transaction);

      setTimeout(() => {
        router.replace({
          pathname: "/success",
          params: {
            txnId,
            merchantName,
            upiId,
            amount: String(payAmount),
            remainingBalance: String(remainingBalance),
            bank: "Union Bank of India",
            payer: "GOGOBHAIYA",
            status: "SUCCESS",
            date: transaction.date,
          },
        });
      }, 1500);
    } catch (error) {
      setLoading(false);
      Alert.alert("Payment Failed", "Something went wrong.");
      setPin("");
    } finally {
      isProcessing.current = false;
    }
  };

  const backspace = () => {
    if (loading || pinStatus === "correct" || showBiometric) return;
    setPin((prev) => prev.slice(0, -1));
    setPinStatus("idle");
  };

  // --- EXACT CLONE KEY COMPONENT ---
  const Key = React.memo(
    ({
      value,
      isPay = false,
      isBackspace = false,
    }: {
      value: string;
      isPay?: boolean;
      isBackspace?: boolean;
    }) => (
      <TouchableOpacity
        style={[
          styles.numKey,
          isPay && styles.payKey,
          isBackspace && styles.backspaceKey,
        ]}
        onPress={() => {
          if (isPay) {
            if (pin.length === 6 && pin === CORRECT_PIN) {
              if (!showBiometric) {
                setPinStatus("correct");
                setTimeout(() => {
                  setPinStatus("idle");
                  startBiometricFlow();
                }, 400);
              }
            } else if (pin.length !== 6) {
              Alert.alert("Error", "Please enter a 6-digit PIN.");
            } else {
              setPinStatus("incorrect");
              Vibration.vibrate(200);
              Animated.sequence([
                Animated.timing(shakeAnim, {
                  toValue: 10,
                  duration: 50,
                  useNativeDriver: true,
                }),
                Animated.timing(shakeAnim, {
                  toValue: -10,
                  duration: 50,
                  useNativeDriver: true,
                }),
                Animated.timing(shakeAnim, {
                  toValue: 10,
                  duration: 50,
                  useNativeDriver: true,
                }),
                Animated.timing(shakeAnim, {
                  toValue: -10,
                  duration: 50,
                  useNativeDriver: true,
                }),
                Animated.timing(shakeAnim, {
                  toValue: 0,
                  duration: 50,
                  useNativeDriver: true,
                }),
              ]).start();
            }
          } else if (isBackspace) {
            backspace();
          } else {
            handlePress(value);
          }
        }}
      >
        {isPay ? (
          <Text style={styles.payText}>Pay</Text>
        ) : isBackspace ? (
          <Ionicons name="backspace-outline" size={24} color="#111" />
        ) : (
          <Text style={styles.keyText}>{value}</Text>
        )}
      </TouchableOpacity>
    ),
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* --- TOP HEADER --- */}
      <View style={styles.topSection}>
        <View style={styles.header}>
          <Image
            source={{
              uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6wu22PJ5fKXzqnGfYu3-Mmxw20Nao5j5tYk1FxlL0ug&s",
            }}
            style={styles.upiLogo}
          />
          <TouchableOpacity onPress={() => router.back()}>
            <MaterialIcons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        <Text style={styles.bankAccountText}>
          Union Bank Of India · • • • 7532
        </Text>

        {/* --- LIGHT YELLOW PAYMENT BOX --- */}
        <View style={styles.paymentDetailsCard}>
          <View>
            <Text style={styles.payAmountText}>Pay ₹{amount || "1.00"}</Text>
            <Text style={styles.merchantText}>
              To {merchantName?.toUpperCase() || "SURESH SHARMA"}
            </Text>
          </View>

          {/* RUPEE ICON -> ARROW -> PROFILE ICON */}
          <View style={styles.rightIconsContainer}>
            <Text style={styles.rupeeIconText}>₹</Text>
            <MaterialIcons name="arrow-forward" size={14} color="#111" />
            <View style={styles.profileIconWrapper}>
              <MaterialIcons name="person" size={15} color="#FFF" />
            </View>
          </View>
        </View>
      </View>

      {/* --- MIDDLE SECTION (PIN CIRCLES) --- */}
      <View style={styles.middleSection}>
        <Text style={styles.enterPinText}>Enter your PIN</Text>

        {/* 6 Circles with exact spacing */}
        <Animated.View
          style={[styles.pinRow, { transform: [{ translateX: shakeAnim }] }]}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const isFilled = pin.length > i;
            return (
              <View
                key={i}
                style={[
                  styles.pinCircle,
                  isFilled && styles.pinCircleFilled,
                  pinStatus === "incorrect" && styles.pinCircleError,
                ]}
              />
            );
          })}
        </Animated.View>

        {/* Success Checkmark */}
        {pinStatus === "correct" && (
          <View style={styles.successCheckContainer}>
            <MaterialIcons name="check" size={20} color="#1A4AD6" />
          </View>
        )}
      </View>

      {/* --- BOTTOM SECTION (WARNING OUTSIDE & EXACT NUMPAD) --- */}
      <View style={styles.bottomSection}>
        {/* WARNING TEXT RESTORED OUTSIDE NUMPAD BOX */}
        <View style={styles.warningContainer}>
          <MaterialIcons name="info-outline" size={15} color="#D4B643" />
          <Text style={styles.warningText}>
            Never enter your UPI PIN to receive money
          </Text>
        </View>

        {/* --- NUMPAD CONTAINER --- */}
        <View style={styles.keypadBackground}>
          <View style={styles.keyRow}>
            <Key value="1" />
            <Key value="2" />
            <Key value="3" />
          </View>
          <View style={styles.keyRow}>
            <Key value="4" />
            <Key value="5" />
            <Key value="6" />
          </View>
          <View style={styles.keyRow}>
            <Key value="7" />
            <Key value="8" />
            <Key value="9" />
          </View>
          <View style={styles.keyRow}>
            <Key value="Backspace" isBackspace={true} />
            <Key value="0" />
            <Key value="Pay" isPay={true} />
          </View>
        </View>
      </View>

      {/* --- BIOMETRIC MODAL --- */}
      <Modal
        visible={showBiometric}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowBiometric(false)}
      >
        <View style={styles.biometricOverlay}>
          <Animated.View
            style={[
              styles.biometricContainer,
              { transform: [{ scale: scaleAnim }] },
            ]}
          >
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <MaterialIcons name="fingerprint" size={80} color="#002970" />
            </Animated.View>
            <Text style={styles.biometricTitle}>Confirm fingerprint</Text>
            <Text style={styles.biometricSub}>
              Place your finger on the sensor
            </Text>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  // --- TOP HEADER ---
  topSection: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  upiLogo: {
    width: 60,
    height: 22,
    resizeMode: "contain",
  },
  bankAccountText: {
    fontSize: 13.5,
    color: "#222222",
    marginTop: 22,
    fontWeight: "600",
  },

  // --- LIGHT YELLOW BOX ---
  paymentDetailsCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    backgroundColor: "#FFF8E7",
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  payAmountText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111111",
  },
  merchantText: {
    fontSize: 13,
    color: "#555555",
    marginTop: 4,
    textTransform: "uppercase",
    fontWeight: "600",
  },

  // --- RUPEE -> ARROW -> PROFILE ICON PILL ---
  rightIconsContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
  },
  rupeeIconText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111111",
  },
  profileIconWrapper: {
    backgroundColor: "#1A4AD6",
    width: 22,
    height: 22,
    borderRadius: 5,
    justifyContent: "center",
    alignItems: "center",
  },

  // --- MIDDLE (PIN CIRCLES) ---
  middleSection: {
    paddingTop: 36,
    paddingBottom: 20,
    alignItems: "center",
    justifyContent: "flex-start",
    flex: 1,
  },
  enterPinText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111111",
    marginBottom: 24,
  },
  pinRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
  },
  pinCircle: {
    width: 16,
    height: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#444444",
    backgroundColor: "transparent",
  },
  pinCircleFilled: {
    backgroundColor: "#111111",
    borderColor: "#111111",
  },
  pinCircleError: {
    borderColor: "#E53935",
    backgroundColor: "#E53935",
  },
  successCheckContainer: {
    marginTop: 14,
  },

  // --- BOTTOM (WARNING & NUMPAD) ---
  bottomSection: {
    width: "100%",
    justifyContent: "flex-end",
  },
  warningContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  warningText: {
    fontSize: 15,
    color: "#555555",
    marginLeft: 6,
    fontWeight: "600",
  },
  keypadBackground: {
    backgroundColor: "#F1F3F5",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },

  // --- NUMPAD ROUNDED KEYS ---
  keyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  numKey: {
    flex: 1,
    height: 58,
    backgroundColor: "#FFFFFF",
    marginHorizontal: 5,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  keyText: {
    fontSize: 26,
    fontWeight: "700",
    color: "#111111",
  },
  backspaceKey: {
    backgroundColor: "#FFFFFF",
  },
  payKey: {
    backgroundColor: "#2E4FBA", // Solid Blue Pay Button
  },
  payText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  // --- BIOMETRIC MODAL ---
  biometricOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  biometricContainer: {
    width: width * 0.7,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 30,
    alignItems: "center",
    elevation: 10,
  },
  biometricTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 20,
    color: "#333",
  },
  biometricSub: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginTop: 6,
  },
});
