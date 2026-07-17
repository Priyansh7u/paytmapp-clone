import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function UpdateScreen() {
  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Back Arrow */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={28} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Main Content Area */}
      <View style={styles.contentContainer}>
        {/* IMPORTANT: Replace the source below with your actual local PNG path.
          Example: require('./assets/paytm-update-icon.png') 
        */}
        <Image
          source={{
            uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSLBNm_zg-YxlOdt4EvBdfiMPxqnUVSFu31hAgSWsp1oA&s=10",
          }}
          style={styles.illustration}
          resizeMode="contain"
        />

        <Text style={styles.titleText}>
          Update Your Paytm App to{"\n"}process this request
        </Text>

        <Text style={styles.subtitleText}>
          You are using an older version of the Paytm app.{"\n"}Please update to
          the latest version.
        </Text>
      </View>

      {/* Bottom Button */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.updateButton} activeOpacity={0.8}>
          <Text style={styles.updateButtonText}>Update Now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA", // Matches the light off-white background
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  contentContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    // Pushes the content slightly upwards to match the image's vertical weighting
    marginTop: -60,
  },
  illustration: {
    width: 120,
    height: 160,
    marginBottom: 32,
  },
  titleText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#000",
    textAlign: "center",
    lineHeight: 30,
    marginBottom: 16,
  },
  subtitleText: {
    fontSize: 15,
    fontWeight: "400",
    color: "#000", // Dark text to match the subtitle in the image
    textAlign: "center",
    lineHeight: 22,
  },
  bottomContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24, // Anchors it nicely above the device's bottom edge
  },
  updateButton: {
    backgroundColor: "#003282", // Exact deep Paytm blue color
    paddingVertical: 16,
    borderRadius: 30, // Creates the pill-shaped button
    alignItems: "center",
    justifyContent: "center",
  },
  updateButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
