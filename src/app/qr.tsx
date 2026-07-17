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

// ==========================================
// UI COMPONENT
// ==========================================
const AnimatedGlowBorder = ({ children }: { children: React.ReactNode }) => {
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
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
              merchantInfo: JSON.stringify(merchantInfo), // Passes string URLs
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
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={handleScan}
        enableTorch={torchOn}
        autofocus="on"
        animateShutter={false}
      />

      <SafeAreaView style={styles.overlayContainer} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <MaterialIcons name="arrow-back" size={28} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan any QR code</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.frameWrapper}>
          <AnimatedGlowBorder>
            <View style={styles.frameCenter} />
          </AnimatedGlowBorder>
        </View>

        <View style={styles.bottomSection}>
          <View style={styles.bottomToolbar}>
            <TouchableOpacity
              style={styles.torchBtn}
              onPress={() => setTorchOn(!torchOn)}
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
                  color="#333"
                  style={{ marginHorizontal: 12 }}
                />
              </TouchableOpacity>
              <TextInput
                style={styles.searchInput}
                placeholder="Enter Mob. Number, UPI ID or Name"
                placeholderTextColor="#888"
                value={searchText}
                onChangeText={setSearchText}
                returnKeyType="search"
                onSubmitEditing={handleSearchSubmit}
              />
            </View>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  overlayContainer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: "space-between",
    paddingBottom: 20,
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  backBtn: { padding: 8 },
  headerTitle: { color: "white", fontSize: 24, fontWeight: "bold" },
  frameWrapper: { flex: 1, justifyContent: "center", alignItems: "center" },
  frameCenter: { width: 260, height: 260 },
  glowContainer: {
    width: 270,
    height: 270,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  glowBorder: {
    position: "absolute",
    width: 270,
    height: 270,
    borderRadius: 135,
    borderWidth: 3,
    borderColor: "transparent",
    borderTopColor: "#00BAF2",
    borderBottomColor: "#00BAF2",
    shadowColor: "#00BAF2",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
  },
  staticFrame: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
  },
  bottomSection: { paddingHorizontal: 20, paddingBottom: 10 },
  bottomToolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginBottom: 25,
  },
  torchBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  galleryBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
    justifyContent: "center",
    alignItems: "center",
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
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 16,
    color: "#000",
    paddingRight: 20,
  },
});
