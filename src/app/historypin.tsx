import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    Image,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    Vibration,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

// Use exact logo from your original code
const BANK_LOGO_URL =
  "https://companieslogo.com/img/orig/UNIONBANK.NS-5bba728d.png?t=1720244494";

export default function HistoryPinScreen() {
  const router = useRouter();

  const [pin, setPin] = useState("");
  const [pinStatus, setPinStatus] = useState<"idle" | "correct" | "incorrect">(
    "idle",
  );

  // Animation refs
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const isProcessing = useRef(false);

  const CORRECT_PIN = "668466";

  const handlePress = (digit: string) => {
    if (isProcessing.current || pinStatus === "correct") return;
    if (pin.length >= 6) return;

    setPin((prev) => prev + digit);
    setPinStatus("idle");
  };

  const backspace = () => {
    if (isProcessing.current || pinStatus === "correct") return;
    setPin((prev) => prev.slice(0, -1));
    setPinStatus("idle");
  };

  // Auto-verify when 6 digits entered
  useEffect(() => {
    if (pin.length === 6 && pinStatus !== "correct") {
      verifyPin(pin);
    }
  }, [pin]);

  // --- YOUR EXACT BACKEND LOGIC (UNTOUCHED) ---
  const verifyPin = async (enteredPin: string) => {
    if (isProcessing.current) return;
    isProcessing.current = true;

    if (enteredPin === CORRECT_PIN) {
      setPinStatus("correct");
      Vibration.vibrate(100);

      setTimeout(() => {
        isProcessing.current = false;
        router.replace({
          pathname: "/history",
          params: { isAuthorized: "true" },
        });
      }, 500);
    } else {
      // INCORRECT PIN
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
        setPin("");
        setPinStatus("idle");
        isProcessing.current = false;
      }, 1000);
    }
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
              verifyPin(pin);
            } else if (pin.length !== 6) {
              // Simple alert if user tries to submit before entering 6 digits
              // Handled by logic below, but matching style
            } else {
              // Trigger error state if they press pay on wrong pin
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
                setPin("");
                setPinStatus("idle");
                isProcessing.current = false;
              }, 1000);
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
          <Image source={{ uri: BANK_LOGO_URL }} style={styles.upiLogo} />
          <TouchableOpacity onPress={() => router.back()}>
            <MaterialIcons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        <Text style={styles.bankAccountText}>
          Union Bank Of India · • • • 7532
        </Text>

        {/* --- LIGHT YELLOW PAYMENT BOX (Mimicking "Check Balance" layout) --- */}
        <View style={styles.paymentDetailsCard}>
          <View>
            <Text style={styles.payAmountText}>Check Balance</Text>
            <Text style={styles.merchantText}>SAVINGS ACCOUNT</Text>
          </View>

          {/* Matching the RUPEE -> ARROW -> PROFILE structure */}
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

      {/* --- BOTTOM SECTION (WARNING OUTSIDE & NUMPAD) --- */}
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
    fontSize: 16,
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
    backgroundColor: "#F1F3F5", // Specifically chosen slightly off-white as requested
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
    marginBottom: 8,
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
});
