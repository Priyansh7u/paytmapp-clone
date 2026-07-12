import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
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
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

// ==========================================
// 1. ANIMATED SCAN BUTTON
// ==========================================
function FloatingScanButton() {
  const scale = useSharedValue(1);
  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.08, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, []);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View style={[styles.floatingBtnWrapper, animatedStyle]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => router.push("/qr")}
        style={styles.floatingBtn}
      >
        <View style={styles.qrIconBg}>
          <MaterialIcons name="qr-code-scanner" size={22} color="#FFFFFF" />
        </View>
        <Text style={styles.floatingText}>Scan QR</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ==========================================
// 2. MAIN APP
// ==========================================
export default function IndexScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9F9F9" />

      {/* --- HEADER --- */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <MaterialIcons name="person" size={24} color="#FFFFFF" />
        </View>
        <Image
          source={{
            uri: "https://cdn.brandfetch.io/idRNBjXRVq/theme/light/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1700163043069",
          }}
          style={styles.logoImage}
        />
        <View style={styles.headerIcons}>
          <MaterialIcons name="search" size={26} color="#333" />
          <MaterialIcons
            name="notifications-none"
            size={26}
            color="#333"
            style={{ marginLeft: 18 }}
          />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 }}
      >
        {/* --- 1. UPI MONEY TRANSFER --- */}
        <Text style={styles.sectionTitle}>UPI Money Transfer</Text>
        <View style={styles.card}>
          <View style={styles.gridRow}>
            <UPIIcon
              icon="qr-code-scanner"
              label="Scan & Pay"
              onPress={() => router.push("/qr")}
            />
            <UPIIcon icon="compare-arrows" label="To Mobile / Contact" />
            <UPIIcon icon="account-balance" label="To Bank & Self A/c" />
            <UPIIcon icon="history" label="Balance & History" />
          </View>
        </View>

        {/* --- BANNER 1 --- */}
        <View style={styles.bannerContainer}>
          <Image
            source={{
              uri: "https://cdn.brandfetch.io/idRNBjXRVq/w/1500/h/500/theme/dark/idBgivP_cu.jpeg?c=1bxid64Mup7aczewSAYMX&t=1764485349159",
            }}
            style={styles.bannerImage}
          />
        </View>

        {/* --- 2. CREDIT SCORE & FLIGHTS --- */}
        <View style={styles.twoColContainer}>
          <View style={[styles.halfCard, { marginRight: 8 }]}>
            <View style={styles.cardRow}>
              <MaterialIcons name="speed" size={22} color="#002970" />
              <Text style={styles.cardTitle}>Credit Score</Text>
            </View>
            <Text style={styles.cardSubtext}>
              Free, 1-tap check : no impact on score
            </Text>
          </View>
          <View style={[styles.halfCard, { marginLeft: 8 }]}>
            <View style={styles.cardRow}>
              <MaterialIcons name="flight-takeoff" size={22} color="#002970" />
              <Text style={styles.cardTitle}>Flights @15% Off</Text>
            </View>
          </View>
        </View>

        {/* --- 3. PILL ROWS --- */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          style={{ marginBottom: 16 }}
        >
          <PillBtn icon="flash-on" text="What's New" />
          <PillBtn icon="card-giftcard" text="Refer & Win" />
          <PillBtn icon="money-off" text="Cashback & Offers" />
        </ScrollView>

        {/* --- 4. TRAVEL & TICKETS (Clickable) --- */}
        <Text style={styles.sectionTitle}>Travel & Tickets</Text>
        <View style={styles.card}>
          <View style={styles.gridRow}>
            <LineIcon
              icon="flight-takeoff"
              label="Flight"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="train"
              label="Train"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="directions-bus"
              label="Bus"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="hotel"
              label="Hotels"
              onPress={() => router.push("/payment")}
            />
          </View>
          <View style={[styles.rowStart, { marginTop: 16 }]}>
            <PillSmall
              icon="train"
              text="Metro Tickets"
              onPress={() => router.push("/payment")}
            />
            <PillSmall
              icon="flight-takeoff"
              text="Track Flight Status"
              style={{ marginLeft: 12 }}
              onPress={() => router.push("/payment")}
            />
          </View>
        </View>

        {/* --- 5. GOLD & SILVER (Clickable) --- */}
        <Text style={styles.sectionTitle}>Gold & Silver</Text>
        <View style={styles.card}>
          <View style={styles.gridRow}>
            <LineIcon
              icon="monetization-on"
              label="Save Gold Daily"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="shopping-bag"
              label="Buy Gold"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="shopping-bag"
              label="Buy Silver"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="notifications-none"
              label="Gold Price Alert"
              onPress={() => router.push("/payment")}
            />
          </View>
        </View>

        {/* --- 6. FINANCIAL SERVICES (Clickable) --- */}
        <Text style={styles.sectionTitle}>Financial Services</Text>
        <View style={styles.card}>
          <View style={[styles.gridRow, { marginBottom: 16 }]}>
            <LineIcon
              icon="monetization-on"
              label="Loan"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="bar-chart"
              label="Mutual Fund"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="health-and-safety"
              label="Insurance"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="speed"
              label="Free Credit Score"
              onPress={() => router.push("/payment")}
            />
          </View>
          <View style={styles.gridRow}>
            <LineIcon
              icon="payments"
              label="Paytm Postpaid"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="trending-up"
              label="Stocks"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="credit-card"
              label="Get Credit Card"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="grid-view"
              label="View All"
              onPress={() => router.push("/payment")}
            />
          </View>
        </View>

        {/* --- 7. FREE TOOLS --- */}
        <Text style={styles.sectionTitle}>Free Tools</Text>
        <View style={styles.card}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12 }}
          >
            <TouchableOpacity
              style={[styles.toolBox, { backgroundColor: "#E8F5E9" }]}
              onPress={() => router.push("/payment")}
            >
              <Text style={styles.toolTitle}>Check Your Credit Score</Text>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/3456/3456490.png",
                }}
                style={styles.toolImage}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toolBox,
                { backgroundColor: "#FFF8E1", marginLeft: 12 },
              ]}
              onPress={() => router.push("/payment")}
            >
              <Text style={styles.toolTitle}>Set Gold Price Alerts</Text>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/8637/8637446.png",
                }}
                style={styles.toolImage}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toolBox,
                { backgroundColor: "#FFEBEE", marginLeft: 12 },
              ]}
              onPress={() => router.push("/payment")}
            >
              <Text style={styles.toolTitle}>Track Your Spends</Text>
              <Image
                source={{
                  uri: "https://cdn-icons-png.flaticon.com/512/2830/2830307.png",
                }}
                style={styles.toolImage}
              />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* --- 8. DO MORE (Clickable) --- */}
        <Text style={styles.sectionTitle}>Do More with Paytm</Text>
        <View style={styles.card}>
          <View style={[styles.gridRow, { marginBottom: 16 }]}>
            <LineIcon
              icon="local-offer"
              label="Claim Deals"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="card-giftcard"
              label="Gift Vouchers"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="money-off"
              label="Cashback & Offers"
              onPress={() => router.push("/payment")}
            />
            <LineIcon
              icon="grid-view"
              label="See All Services"
              onPress={() => router.push("/payment")}
            />
          </View>
        </View>

        {/* --- BANNER 2 --- */}
        <View style={styles.bannerContainer}>
          <Image
            source={{
              uri: "https://img.freepik.com/free-vector/gradient-ui-ux-elements-background_23-2149056159.jpg",
            }}
            style={styles.bannerImage}
          />
        </View>

        {/* --- 9. PROMOTED (Clickable) --- */}
        <Text style={styles.sectionTitle}>Promoted</Text>
        <View style={styles.card}>
          <View style={styles.gridRow}>
            <BrandBox label="Flipkart" url="https://www.flipkart.com" />
            <BrandBox label="AJIO" url="https://www.ajio.com" />
            <BrandBox label="GIVA" url="https://www.giva.co" />
            <BrandBox label="JioSaavn" url="https://www.jiosaavn.com" />
          </View>
        </View>

        {/* --- 10. YOU ❤️ PAYTM --- */}
        <TouchableOpacity
          style={styles.footerCard}
          onPress={() => Linking.openURL("https://paytm.com/refer")}
        >
          <Text style={styles.footerText}>You ❤️ Paytm</Text>
          <Text style={styles.footerSubtext}>
            Your friends are going to love us too!
          </Text>
          <View style={styles.referBtn}>
            <Text style={styles.referText}>Refer & Win up to ₹200 →</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>

      {/* --- FLOATING SCAN QR BUTTON --- */}
      <FloatingScanButton />
    </SafeAreaView>
  );
}

// ==========================================
// 3. HELPER COMPONENTS (All Clickable Now)
// ==========================================
const UPIIcon = ({
  icon,
  label,
  onPress,
}: {
  icon: any;
  label: string;
  onPress?: any;
}) => (
  <TouchableOpacity
    onPress={onPress}
    style={{ alignItems: "center", width: "25%" }}
  >
    <View style={styles.blueCircle}>
      <MaterialIcons name={icon} size={26} color="#FFFFFF" />
    </View>
    <Text style={styles.gridLabel}>{label}</Text>
  </TouchableOpacity>
);

const LineIcon = ({
  icon,
  label,
  onPress,
}: {
  icon: any;
  label: string;
  onPress?: any;
}) => (
  <TouchableOpacity
    onPress={onPress}
    style={{ alignItems: "center", width: "25%" }}
  >
    <MaterialIcons
      name={icon}
      size={28}
      color="#00BAF2"
      style={{ marginBottom: 8 }}
    />
    <Text style={styles.gridLabel}>{label}</Text>
  </TouchableOpacity>
);

const PillBtn = ({ icon, text }: { icon: any; text: string }) => (
  <TouchableOpacity style={styles.pillBtn}>
    <MaterialIcons name={icon} size={18} color="#002970" />
    <Text style={styles.pillBtnText}>{text}</Text>
  </TouchableOpacity>
);

const PillSmall = ({
  icon,
  text,
  style,
  onPress,
}: {
  icon: any;
  text: string;
  style?: any;
  onPress?: any;
}) => (
  <TouchableOpacity onPress={onPress} style={[styles.pillSmall, style]}>
    <MaterialIcons name={icon} size={16} color="#002970" />
    <Text style={styles.pillSmallText}>{text}</Text>
  </TouchableOpacity>
);

const BrandBox = ({ label, url }: { label: string; url: string }) => (
  <TouchableOpacity
    onPress={() => Linking.openURL(url)}
    style={{ alignItems: "center", width: "25%" }}
  >
    <View style={styles.brandBox}>
      <Text style={styles.brandLetter}>{label[0]}</Text>
    </View>
    <Text style={styles.brandLabel}>{label}</Text>
  </TouchableOpacity>
);

// ==========================================
// 4. STYLES
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9F9F9" },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E8F0FE",
    justifyContent: "center",
    alignItems: "center",
  },
  logoImage: { width: 100, height: 32, resizeMode: "contain" },
  headerIcons: { flexDirection: "row", alignItems: "center" },

  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter",
    fontWeight: "700",
    color: "#002970",
    marginHorizontal: 16,
    marginBottom: 14,
    marginTop: 24,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 16,
    marginHorizontal: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
  },
  gridRow: { flexDirection: "row", justifyContent: "space-between" },

  blueCircle: {
    width: 52,
    height: 52,
    backgroundColor: "#002970",
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  gridLabel: {
    fontSize: 13,
    fontFamily: "Inter",
    fontWeight: "500",
    textAlign: "center",
    color: "#333",
    lineHeight: 18,
  },

  twoColContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  halfCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    minHeight: 100,
  },
  cardRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
    color: "#002970",
  },
  cardSubtext: { fontSize: 13, color: "#666", lineHeight: 20, marginTop: 4 },

  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 25,
    paddingVertical: 10,
    paddingHorizontal: 18,
    marginRight: 10,
    elevation: 2,
  },
  pillBtnText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#002970",
    marginLeft: 8,
  },
  rowStart: { flexDirection: "row", paddingHorizontal: 4 },
  pillSmall: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F6F8",
    borderRadius: 25,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  pillSmallText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#002970",
    marginLeft: 8,
  },

  bannerContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
    height: 140,
  },
  bannerImage: { width: "100%", height: "100%", resizeMode: "cover" },

  brandBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#F4F6F8",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  brandLetter: { color: "#333", fontWeight: "bold", fontSize: 18 },
  brandLabel: { fontSize: 13, fontWeight: "500", color: "#333" },

  toolBox: {
    width: width / 2.8,
    height: 120,
    borderRadius: 16,
    padding: 12,
    justifyContent: "space-between",
    alignItems: "center",
  },
  toolTitle: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    color: "#333",
    lineHeight: 18,
  },
  toolImage: { width: 45, height: 45, resizeMode: "contain", marginTop: 4 },

  footerCard: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 20,
    alignItems: "center",
  },
  footerText: { fontSize: 18, fontWeight: "600", color: "#002970" },
  footerSubtext: {
    fontSize: 13,
    color: "#666",
    marginTop: 4,
    marginBottom: 12,
  },
  referBtn: {
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 25,
  },
  referText: { fontSize: 13, fontWeight: "bold", color: "#002970" },

  floatingBtnWrapper: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    zIndex: 10,
  },
  floatingBtn: {
    width: 170,
    height: 54,
    backgroundColor: "#002970",
    borderRadius: 30,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    elevation: 10,
    shadowColor: "#002970",
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  qrIconBg: {
    padding: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 6,
    marginRight: 12,
  },
  floatingText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 17 },
});
