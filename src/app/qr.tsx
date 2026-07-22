import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Camera, CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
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
import { getMerchantInfo } from "../services/merchantService";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// ==========================================
// CLEAN & ULTRA-SMOOTH PERIMETER LASER SCANNER
// ==========================================
const PremiumEdgeScanner = ({ children }: { children: React.ReactNode }) => {
  const moveAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(moveAnim, {
        toValue: 1,
        duration: 1300, // Fast, ultra-sleek perimeter loop
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }),
    ).start();
  }, [moveAnim]);

  // Synchronized translations across all four edges
  const topX = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH * 0.7, SCREEN_WIDTH],
  });
  const rightY = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_HEIGHT * 0.5, SCREEN_HEIGHT],
  });
  const bottomX = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_WIDTH, -SCREEN_WIDTH * 0.7],
  });
  const leftY = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT, -SCREEN_HEIGHT * 0.5],
  });

  // Seamless opacity fading when reaching screen boundaries
  const trailOpacity = moveAnim.interpolate({
    inputRange: [0, 0.08, 0.92, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <View style={styles.glowWrapper}>
      {/* Top Edge Laser Track */}
      <View style={[styles.trackHorizontal, { top: 0 }]}>
        <Animated.View
          style={[
            styles.laserHorizontal,
            { transform: [{ translateX: topX }], opacity: trailOpacity },
          ]}
        >
          <View style={styles.laserCoreHorizontal} />
        </Animated.View>
      </View>

      {/* Right Edge Laser Track */}
      <View style={[styles.trackVertical, { right: 0 }]}>
        <Animated.View
          style={[
            styles.laserVertical,
            { transform: [{ translateY: rightY }], opacity: trailOpacity },
          ]}
        >
          <View style={styles.laserCoreVertical} />
        </Animated.View>
      </View>

      {/* Bottom Edge Laser Track */}
      <View style={[styles.trackHorizontal, { bottom: 0 }]}>
        <Animated.View
          style={[
            styles.laserHorizontal,
            { transform: [{ translateX: bottomX }], opacity: trailOpacity },
          ]}
        >
          <View style={styles.laserCoreHorizontal} />
        </Animated.View>
      </View>

      {/* Left Edge Laser Track */}
      <View style={[styles.trackVertical, { left: 0 }]}>
        <Animated.View
          style={[
            styles.laserVertical,
            { transform: [{ translateY: leftY }], opacity: trailOpacity },
          ]}
        >
          <View style={styles.laserCoreVertical} />
        </Animated.View>
      </View>

      {/* Main UI Overlay */}
      {children}
    </View>
  );
};

export default function QRScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [torchOn, setTorchOn] = useState(false);
  const [searchText, setSearchText] = useState("");

  const isProcessing = useRef(false);
  const lastScannedData = useRef<string>("");
  const lastScannedTime = useRef<number>(0);

  // ✅ ONLY HAPTIC FEEDBACK (Sound removed)
  const playSuccessFeedback = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {}
  };

  const saveToHistory = async (upiId: string, merchantName: string) => {
    try {
      const historyKey = "@qr_history";
      const existing = await AsyncStorage.getItem(historyKey);
      let history = existing ? JSON.parse(existing) : [];
      const newEntry = { upiId, merchantName, timestamp: Date.now() };
      history = history.filter((item: any) => item.upiId !== upiId);
      history.unshift(newEntry);
      if (history.length > 20) history.pop();
      await AsyncStorage.setItem(historyKey, JSON.stringify(history));
    } catch (error) {}
  };

  const validateUPI = (data: string) => {
    if (!data.startsWith("upi://pay")) return null;
    try {
      const query = data.split("?")[1];
      const params = new URLSearchParams(query);
      const pa = params.get("pa");
      const pn = params.get("pn");
      const am = params.get("am");
      const tn = params.get("tn");
      const cu = params.get("cu");

      if (!pa || !pa.trim() || !pa.includes("@")) return null;
      if (cu && cu !== "INR") return null;
      if (am && Number(am) < 0) return null;

      return {
        merchantName: decodeURIComponent(pn || ""),
        upiId: pa,
        amount: am || "",
        note: decodeURIComponent(tn || ""),
        currency: cu || "INR",
      };
    } catch {
      return null;
    }
  };

  const classifyQRType = (
    data: string,
  ): { type: string; action?: () => void } => {
    if (data.startsWith("upi://pay")) return { type: "UPI" };
    if (data.startsWith("WIFI:"))
      return {
        type: "WiFi",
        action: () =>
          Alert.alert("WiFi QR", "Do you want to connect to this WiFi?", [
            { text: "Cancel", style: "cancel" },
            { text: "Connect", onPress: () => {} },
          ]),
      };
    if (data.startsWith("tel:"))
      return {
        type: "Contact",
        action: () =>
          Alert.alert("Contact QR", "Do you want to save this contact?", [
            { text: "Cancel", style: "cancel" },
            { text: "Save Contact", onPress: () => {} },
          ]),
      };
    if (data.startsWith("http") || data.startsWith("www"))
      return {
        type: "URL",
        action: () =>
          Alert.alert("URL QR", "Open this link in browser?", [
            { text: "Cancel", style: "cancel" },
            { text: "Open", onPress: () => {} },
          ]),
      };
    return { type: "Unknown" };
  };

  const handleScan = useCallback(
    async ({ data }: { data: string }) => {
      if (isProcessing.current) return;

      const now = Date.now();
      if (
        lastScannedData.current === data &&
        now - lastScannedTime.current < 3000
      ) {
        return;
      }

      isProcessing.current = true;
      try {
        const { type, action } = classifyQRType(data);

        if (type !== "UPI") {
          if (action) action();
          else Alert.alert("Invalid QR", `This is a ${type} QR code.`);
          return;
        }

        const payment = validateUPI(data);
        if (!payment) {
          Alert.alert(
            "Invalid QR",
            "This QR is corrupted. Please move closer and hold steady.",
          );
          return;
        }

        const merchantInfo = getMerchantInfo(
          payment.upiId,
          payment.merchantName,
        );
        await saveToHistory(payment.upiId, payment.merchantName || "Unknown");
        await playSuccessFeedback();

        setTimeout(() => {
          router.push({
            pathname: "/payment",
            params: {
              ...payment,
              merchantInfo: JSON.stringify(merchantInfo),
            },
          });
        }, 300);
      } finally {
        isProcessing.current = false;
        lastScannedData.current = data;
        lastScannedTime.current = now;
      }
    },
    [router],
  );

  const handlePickImage = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow access to photo gallery.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        allowsMultipleSelection: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        const scanned = await Camera.scanFromURLAsync(uri, ["qr"]);
        if (scanned && scanned.length > 0) {
          await handleScan({ data: scanned[0].data });
        } else {
          Alert.alert("No QR Found", "No valid QR code found in this image.");
        }
      }
    } catch (error) {
      Alert.alert("Error", "Failed to scan image. Please try again.");
    }
  };

  const handleSearchSubmit = () => {
    if (!searchText.trim()) return;
    const query = searchText.trim();

    const mobileRegex = /^[6-9]\d{9}$/;
    if (mobileRegex.test(query)) {
      router.push({ pathname: "/pay-anyone", params: { mobile: query } });
      return;
    }

    if (query.includes("@")) {
      router.push({ pathname: "/payment", params: { upiId: query } });
      return;
    }

    router.push({ pathname: "/pay-anyone", params: { search: query } });
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Checking camera permission...</Text>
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

  return (
    <View style={styles.container}>
      {/* CAMERA VIEW */}
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={handleScan}
        enableTorch={torchOn}
        autofocus="on"
        animateShutter={false}
      />

      {/* EDGE SCANNER OVERLAY */}
      <PremiumEdgeScanner>
        <SafeAreaView style={styles.overlayContainer} edges={["top", "bottom"]}>
          {/* HEADER */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backBtn}
              activeOpacity={0.7}
            >
              <MaterialIcons name="arrow-back" size={28} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Scan any QR code</Text>
          </View>

          {/* CLEAR CAMERA VIEWPORT */}
          <View style={styles.frameWrapper} />

          {/* CONTROLS & SEARCH BAR */}
          <View style={styles.bottomSection}>
            <View style={styles.bottomToolbar}>
              <TouchableOpacity
                style={styles.torchBtn}
                onPress={() => setTorchOn(!torchOn)}
                activeOpacity={0.8}
              >
                <MaterialIcons
                  name={torchOn ? "highlight" : "flashlight-on"}
                  size={26}
                  color="black"
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.galleryBtn}
                onPress={handlePickImage}
                activeOpacity={0.8}
              >
                <MaterialIcons name="image" size={26} color="white" />
              </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
              <View style={styles.searchBar}>
                <TouchableOpacity onPress={handleSearchSubmit}>
                  <MaterialIcons
                    name="search"
                    size={26}
                    color="#111"
                    style={{ marginLeft: 16, marginRight: 8 }}
                  />
                </TouchableOpacity>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Enter Mob. Number or Name"
                  placeholderTextColor="#666"
                  value={searchText}
                  onChangeText={setSearchText}
                  returnKeyType="search"
                  onSubmitEditing={handleSearchSubmit}
                />
              </View>
            </KeyboardAvoidingView>
          </View>
        </SafeAreaView>
      </PremiumEdgeScanner>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  overlayContainer: {
    flex: 1,
    justifyContent: "space-between",
    zIndex: 2,
  },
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
    backgroundColor: "#00BAF2",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  btnText: { color: "#000", fontWeight: "700" },

  /* ==================================
     EDGE GLOW STYLES
  ====================================*/
  glowWrapper: {
    flex: 1,
    position: "relative",
  },
  trackHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    zIndex: 10,
  },
  trackVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 10,
  },

  /* Horizontal Glowing Laser */
  laserHorizontal: {
    width: SCREEN_WIDTH * 0.6,
    height: 4,
    backgroundColor: "rgba(0, 186, 242, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#00BAF2",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 16,
  },

  /* Vertical Glowing Laser */
  laserVertical: {
    width: 4,
    height: SCREEN_HEIGHT * 0.4,
    backgroundColor: "rgba(0, 186, 242, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#00BAF2",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 16,
  },

  /* Bright Center Line Cores */
  laserCoreHorizontal: {
    width: "80%",
    height: 2,
    backgroundColor: "#FFFFFF",
    borderRadius: 2,
  },
  laserCoreVertical: {
    height: "80%",
    width: 2,
    backgroundColor: "#FFFFFF",
    borderRadius: 2,
  },

  /* HEADER */
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    alignItems: "flex-start",
    marginTop: Platform.OS === "android" ? 15 : 0,
  },
  backBtn: {
    paddingVertical: 6,
    paddingRight: 12,
  },
  headerTitle: {
    color: "white",
    fontSize: 26,
    fontWeight: "700",
    marginTop: 12,
    letterSpacing: -0.2,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },

  frameWrapper: {
    flex: 1,
  },

  /* BOTTOM CONTROLS & SEARCH BAR */
  bottomSection: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 10 : 30,
  },
  bottomToolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  torchBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  galleryBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 30,
    height: 56,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 16,
    color: "#000",
    paddingRight: 20,
    fontWeight: "500",
  },
});
