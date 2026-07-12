import { MaterialIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Easing,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// UI COMPONENT: Glowing Border (Fixed 'children' type error)
const AnimatedGlowBorder = ({ children }: { children: React.ReactNode }) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, [rotateAnim]);

  const rotateInterpolation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.glowContainer}>
      <Animated.View
        style={[
          styles.glowBorder,
          { transform: [{ rotate: rotateInterpolation }] },
        ]}
      />
      <View style={styles.staticFrame} />
      {children}
    </View>
  );
};

export default function QRScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text>Checking camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Camera permission required</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.btnText}>Allow Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- YOUR EXACT UPI LOGIC (Fixed 'result' type error) ---
  function handleScan({ data }: { data: string }) {
    if (scanned) return;
    setScanned(true);

    const qr = data;

    if (!qr.startsWith("upi://pay")) {
      Alert.alert("Invalid QR", "This is not a valid UPI QR.", [
        { text: "Scan Again", onPress: () => setScanned(false) },
      ]);
      return;
    }

    try {
      const query = qr.split("?")[1];
      const params = new URLSearchParams(query);

      const payment = {
        merchantName: decodeURIComponent(params.get("pn") || ""),
        upiId: params.get("pa") || "",
        amount: params.get("am") || "",
        note: decodeURIComponent(params.get("tn") || ""),
        currency: params.get("cu") || "INR",
      };

      router.push({
        pathname: "/payment",
        params: {
          merchantName: payment.merchantName,
          upiId: payment.upiId,
          amount: payment.amount,
          note: payment.note,
          currency: payment.currency,
        },
      });
    } catch {
      Alert.alert("QR Error", "Unable to read QR", [
        { text: "Scan Again", onPress: () => setScanned(false) },
      ]);
    }
  }

  const handlePickImage = () => {
    Alert.alert("Gallery", "Pick image from gallery functionality goes here.");
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill} // ✅ FIXED: absoluteFillObject replaced with absoluteFill
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={handleScan}
        enableTorch={torchOn}
      />

      {/* --- UI OVERLAY (EXACT SCREENSHOT MATCH) --- */}
      <SafeAreaView style={styles.overlayContainer}>
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <MaterialIcons name="arrow-back" size={28} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan any QR code</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Center Frame */}
        <View style={styles.frameWrapper}>
          <AnimatedGlowBorder>
            <View style={styles.frameCenter} />
          </AnimatedGlowBorder>
        </View>

        {/* Bottom Toolbar (Torch & Gallery) */}
        <View style={styles.bottomToolbar}>
          <TouchableOpacity
            style={styles.toolbarBtn}
            onPress={() => setTorchOn(!torchOn)}
          >
            <MaterialIcons
              name={torchOn ? "flash-on" : "flash-off"}
              size={24}
              color="#333"
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolbarBtn} onPress={handlePickImage}>
            <MaterialIcons name="photo-library" size={24} color="#333" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Bottom Floating Search Bar */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons
              name="search"
              size={24}
              color="#333"
              style={{ marginHorizontal: 12 }}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Enter Mob. Number or Name"
              placeholderTextColor="#999"
              value={searchText}
              onChangeText={setSearchText}
              keyboardType="default"
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  // ✅ FIXED: Used absoluteFillObject correctly for overlay
  overlayContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: "space-between",
    paddingBottom: 100,
  },

  // Permission styles
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "black",
  },
  text: { fontSize: 18, marginBottom: 20, color: "white" },
  button: {
    marginTop: 30,
    backgroundColor: "#0066FF",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  btnText: { color: "#fff", fontWeight: "700" },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  backBtn: { padding: 8 },
  headerTitle: { color: "white", fontSize: 22, fontWeight: "bold" },

  // Glowing Frame
  frameWrapper: { flex: 1, justifyContent: "center", alignItems: "center" },
  frameCenter: { width: 260, height: 260 },
  glowContainer: {
    width: 262,
    height: 262,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  glowBorder: {
    position: "absolute",
    width: 270,
    height: 270,
    borderRadius: 135,
    borderWidth: 2,
    borderColor: "transparent",
    borderTopColor: "#00BAF2",
    borderBottomColor: "#00BAF2",
    shadowColor: "#00BAF2",
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  staticFrame: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
  },

  // Bottom Toolbar
  bottomToolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 40,
    marginBottom: 20,
  },
  toolbarBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.9)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },

  // Search Bar
  searchContainer: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 30,
    height: 60,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
  },
  searchInput: { flex: 1, height: "100%", fontSize: 16, color: "#000" },
});
