import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    Easing,
    Image,
    Linking,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ✅ NEW IMPORTS: Unread count for Notifications
import {
    getCriticalCount,
    getUnreadCount,
} from "../storage/notificationStorage";

const { width } = Dimensions.get("window");

// ==========================================
// 1. ANIMATED & SCROLL-RESPONSIVE SCAN BUTTON
// ==========================================
function FloatingScanButton({ visible }: { visible: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Continuous breathing pulse animation
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulseAnimation.start();

    return () => pulseAnimation.stop();
  }, []);

  useEffect(() => {
    if (visible) {
      // Show animation - slide up and fade in
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
      ]).start();
    } else {
      // Hide animation - slide down and fade out
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 100,
          duration: 250,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 250,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 0.8,
          duration: 250,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  return (
    <Animated.View
      style={[
        styles.floatingBtnWrapper,
        {
          transform: [
            { scale: Animated.multiply(scale, pulseAnim) },
            { translateY: translateY },
          ],
          opacity: opacity,
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push("/qr")}
        style={styles.floatingTouchable}
      >
        <LinearGradient
          colors={["#136AC4", "#115298", "#0C3866", "#031F3D"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.floatingBtnGradient}
        >
          <View style={styles.qrIconBg}>
            <MaterialIcons name="qr-code-scanner" size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.floatingText}>Scan QR</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ==========================================
// 2. MAIN APP COMPONENT
// ==========================================
export default function IndexScreen() {
  const [scanBtnVisible, setScanBtnVisible] = useState(true);
  const lastOffsetY = useRef(0);
  const scrollDirection = useRef<"up" | "down" | "idle">("idle");

  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const bannerScrollViewRef = useRef<ScrollView>(null);

  // ✅ NEW: State for unread notifications
  const [unreadCount, setUnreadCount] = useState(0);
  const [criticalCount, setCriticalCount] = useState(0);

  const banners = [
    "https://assetscdn1.paytm.com/images/catalog/view_item/1942488/761925040689554.jpg",
    "https://assetscdn1.paytm.com/images/catalog/view_item/3022660/4291820506003774.png",
    "https://wpblogassets.paytm.com/paytmblog/uploads/2026/06/Pocket-money-1.png",
  ];

  // ✅ NEW: Function to load unread & critical count
  const loadUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadCount();
      const critical = await getCriticalCount();
      setUnreadCount(count);
      setCriticalCount(critical);
    } catch (error) {
      console.error("Error loading unread count:", error);
    }
  }, []);

  // ✅ NEW: Refresh count when screen gets focus
  useFocusEffect(
    useCallback(() => {
      loadUnreadCount();
    }, [loadUnreadCount]),
  );

  useEffect(() => {
    const timer = setInterval(() => {
      let nextIndex = currentBannerIndex + 1;
      if (nextIndex >= banners.length) {
        nextIndex = 0;
      }
      setCurrentBannerIndex(nextIndex);
      bannerScrollViewRef.current?.scrollTo({
        x: nextIndex * (width - 32),
        animated: true,
      });
    }, 3000);

    return () => clearTimeout(timer);
  }, [currentBannerIndex]);

  // ✅ UPDATED: Enhanced scroll handler with smooth animation trigger
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentOffset = event.nativeEvent.contentOffset.y;
    const scrollThreshold = 20; // Minimum scroll distance to trigger animation

    // Detect scroll direction
    if (currentOffset > lastOffsetY.current + scrollThreshold) {
      scrollDirection.current = "down";
    } else if (currentOffset < lastOffsetY.current - scrollThreshold) {
      scrollDirection.current = "up";
    }

    // Show/Hide button based on scroll position and direction
    if (currentOffset <= 15) {
      // At the very top - always show
      if (!scanBtnVisible) setScanBtnVisible(true);
    } else if (
      currentOffset > lastOffsetY.current + 15 &&
      scrollDirection.current === "down"
    ) {
      // Scrolling down - hide button
      if (scanBtnVisible) setScanBtnVisible(false);
    } else if (
      currentOffset < lastOffsetY.current - 10 &&
      scrollDirection.current === "up"
    ) {
      // Scrolling up - show button
      if (!scanBtnVisible) setScanBtnVisible(true);
    }

    lastOffsetY.current = currentOffset;
  };

  // --- Helper for WebView Navigation ---
  const openWebView = (url: string, title: string) => {
    router.push({
      pathname: "/webview",
      params: { url, title },
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        {/* --- HEADER --- */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.push("/profile")}>
            <Image
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQkRAukH2cv5qcVXU-qWcwk5lrbH7LNm5SiGKRe-TpScw&s=10",
              }}
              style={styles.avatar}
            />
          </TouchableOpacity>

          <View style={styles.logoContainer}>
            <Image
              source={{
                uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROL8NWJAxjnTyv9Cf-yW8RRCRDD9yoYbQdTnctEwvn7Q&s=10",
              }}
              style={styles.logoImage}
            />
          </View>

          <View style={styles.headerIcons}>
            <TouchableOpacity onPress={() => router.push("/search")}>
              <MaterialIcons name="search" size={26} color="#1C2126" />
            </TouchableOpacity>

            {/* ✅ UPDATED: Bell Icon with Unread Badge & Critical Badge */}
            <TouchableOpacity
              onPress={() => router.push("/notifications")}
              style={styles.bellContainer}
            >
              <MaterialIcons
                name="notifications-none"
                size={26}
                color="#1C2126"
              />
              {/* Unread Count Badge */}
              {unreadCount > 0 && (
                <View style={styles.badgeContainer}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              )}
              {/* Critical Alert Badge (Red Exclamation) */}
              {criticalCount > 0 && (
                <View style={styles.criticalBadgeContainer}>
                  <Text style={styles.criticalBadgeText}>!</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingBottom: 180 }}
        >
          {/* --- 1. UPI MONEY TRANSFER --- */}
          <Text style={styles.sectionTitle}>UPI Money Transfer</Text>
          <View style={styles.upiContainer}>
            <View style={styles.upiGridRow}>
              <UPIIcon
                icon="qr-code-scanner"
                label1="Scan"
                label2="& Pay"
                onPress={() => router.push("/qr")}
              />
              <UPIIcon
                icon="contacts"
                label1="To Mobile /"
                label2="Contact"
                onPress={() => router.push("/pay-anyone")}
              />
              <UPIIcon
                icon="account-balance"
                label1="To Bank &"
                label2="Self A/c"
                onPress={() => router.push("/recent-payments")}
              />
              <UPIIcon
                icon="receipt-long"
                label1="Balance &"
                label2="History"
                onPress={() => router.push("/history")}
              />
            </View>
          </View>

          {/* --- 2. RECHARGE & BILLS --- */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardSectionTitle}>Recharge & Bills</Text>
              <TouchableOpacity
                onPress={() =>
                  openWebView("https://paytm.com/recharge", "Recharge & Bills")
                }
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139262/4300780470454006.png"
                label1="Mobile"
                label2="Recharge"
                onPress={() =>
                  openWebView("https://paytm.com/recharge", "Mobile Recharge")
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139280/4301801179843778.png"
                label1="Credit"
                label2="Card Bill"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/credit-cards/",
                    "Credit Card Bill",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852465/4300852037182865.png"
                label1="DTH"
                label2="Recharge"
                onPress={() =>
                  openWebView("https://paytm.com/dth-recharge", "DTH Recharge")
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139189/23570772961276.png"
                label1="Electricity"
                label2="Bill"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/electricity-bill-payment",
                    "Electricity Bill",
                  )
                }
              />
            </View>
            <View style={[styles.gridRow, { marginTop: 20 }]}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852462/4300829684406147.png"
                label1="FASTag"
                label2="Recharge"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/fastag-recharge",
                    "FASTag Recharge",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3240134/1916089451230272.png"
                label1="Broadband"
                label2="Landline"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/landline-bill-payment",
                    "Broadband & Landline",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3240113/2239894721908140.png"
                label1="Piped"
                label2="Gas"
                onPress={() =>
                  openWebView("https://paytm.com/gas-bill-payment", "Piped Gas")
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139157/23699134059132.png"
                label1="Water"
                label2="Bill"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/water-bill-payment",
                    "Water Bill",
                  )
                }
              />
            </View>
          </View>

          {/* --- 3. CREDIT SCORE & FLIGHTS --- */}
          <View style={styles.splitContainer}>
            <View style={styles.splitLeftCard}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text style={styles.splitCardTitle}>Credit Score</Text>
                <Image
                  source={{
                    uri: "https://assetscdn1.paytm.com/images/catalog/view_item/3139280/4301801179843778.png",
                  }}
                  style={{ width: 24, height: 24, resizeMode: "contain" }}
                />
              </View>
              <Text style={styles.splitCardSubtext}>
                Free, 1-tap check : no impact on score
              </Text>
            </View>

            <View style={styles.splitRightContainer}>
              <View style={[styles.splitRightCard, { marginBottom: 8 }]}>
                <Image
                  source={{
                    uri: "https://assetscdn1.paytm.com/images/wap/production/20260128/1769583668741.png",
                  }}
                  style={{ width: 18, height: 18, resizeMode: "contain" }}
                />
                <Text style={styles.splitSmallTitle}>Flights @15% Off</Text>
              </View>
              <View style={styles.splitRightCard}>
                <Image
                  source={{
                    uri: "https://assetscdn1.paytm.com/images/catalog/view_item/3240133/2243855800048574.png",
                  }}
                  style={{ width: 20, height: 20, resizeMode: "contain" }}
                />
                <Text style={styles.splitSmallTitle}>What's New</Text>
              </View>
            </View>
          </View>

          {/* --- 4. PILL ROWS --- */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
            style={{ marginBottom: 12 }}
          >
            <PillBtn
              uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSzSiG_BMreXmAAMVTaVxs9DzVA7EGK9f7ZdUcTTM1ugA&s=10"
              text="Refer & Win"
            />
            <PillBtn
              uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTSZfRbilr89NVDR1YrdZzuHoiJu51kPAC12mMDVRdfgQ&s=10"
              text="Cashback & Offers"
            />
            <PillBtn
              uri="https://assetscdn1.paytm.com/images/catalog/view_item/852473/36897106278224582.png"
              text="Wallet Services"
            />
          </ScrollView>

          {/* --- 5. SLIDING BANNER CAROUSEL --- */}
          <View style={styles.bannerContainer}>
            <ScrollView
              ref={bannerScrollViewRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const newIndex = Math.round(
                  e.nativeEvent.contentOffset.x / (width - 32),
                );
                setCurrentBannerIndex(newIndex);
              }}
            >
              {banners.map((url, idx) => (
                <Image
                  key={idx}
                  source={{ uri: url }}
                  style={styles.bannerImage}
                />
              ))}
            </ScrollView>
            <View style={styles.carouselIndicatorContainer}>
              {banners.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.carouselIndicator,
                    currentBannerIndex === idx
                      ? styles.carouselIndicatorActive
                      : null,
                  ]}
                />
              ))}
            </View>
          </View>

          {/* --- 6. INVESTMENTS --- */}
          <Text style={styles.sectionTitle}>Investments</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852474/24077396351472.png"
                label1="Mutual Fund"
                label2="SIP"
                onPress={() =>
                  openWebView(
                    "https://www.paytmmoney.com/mutual-funds",
                    "Mutual Funds",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/857749/24595215721236.png"
                label1="Stocks"
                label2=""
                onPress={() =>
                  openWebView("https://www.paytmmoney.com/stocks", "Stocks")
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3240138/1916692149077142.png"
                label1="NPS"
                label2=""
                onPress={() => openWebView("https://paytm.com/nps", "NPS")}
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852473/36897106278224582.png"
                label1="Save in"
                label2="Gold"
                onPress={() =>
                  openWebView("https://paytm.com/digitalgold", "Save in Gold")
                }
              />
            </View>
          </View>

          {/* --- 7. LOANS & CREDIT CARDS --- */}
          <Text style={styles.sectionTitle}>Loans & Credit Cards</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139191/36896695838480386.png"
                label1="Paytm"
                label2="Postpaid"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/paytm-postpaid/",
                    "Paytm Postpaid",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139191/36896695838480386.png"
                label1="Personal"
                label2="Loan"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/personal-loan/",
                    "Personal Loan",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139191/36896695838480386.png"
                label1="Loan on"
                label2="Mutual Fund"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/loan-against-mutual-funds/",
                    "Loan on Mutual Fund",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852473/36897106278224582.png"
                label1="Gold"
                label2="Loan"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/gold-loan/",
                    "Gold Loan",
                  )
                }
              />
            </View>
            <View style={[styles.gridRow, { marginTop: 20 }]}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139280/4301801179843778.png"
                label1="Free Credit"
                label2="Score"
                onPress={() =>
                  openWebView(
                    "https://credit-score.lending.paytm.com/",
                    "Free Credit Score",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQdg9VSoqEBHBYKPkimVJfQ60OdKAQdiShC6Flrcvw5uA&s=10"
                label1="Get Credit"
                label2="Card"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/credit-cards/",
                    "Get Credit Card",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQdg9VSoqEBHBYKPkimVJfQ60OdKAQdiShC6Flrcvw5uA&s=10"
                label1="Pay Credit"
                label2="Card Bill"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/loans-credit-cards/credit-cards/",
                    "Pay Credit Card Bill",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQiyGPcQ6C8v6fzUEXF6nKmNW5s5EH3Ik1r3dBgtqMGFA&s=10"
                label1="Link RuPay"
                label2="Card to UPI"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/support/upi/activate-rupay-credit-card-on-upi-paytm",
                    "Link RuPay Card to UPI",
                  )
                }
              />
            </View>
          </View>

          {/* --- 8. INSURANCE --- */}
          <Text style={styles.sectionTitle}>Insurance</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSvhPh13Z06WAFJnmWnAvSmC2J_pJeZw9wFjstSPP1yKg&s=10"
                label1="Bike"
                label2="Insurance"
                onPress={() =>
                  openWebView(
                    "https://paytminsurance.co.in/two-wheeler-insurance/",
                    "Bike Insurance",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRvJjt8dtJ-hcfogLrLeKP0S7FNWMjsvXgEpFpFeBDOcA&s=10"
                label1="Car"
                label2="Insurance"
                onPress={() =>
                  openWebView("https://paytminsurance.co.in/", "Car Insurance")
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139205/4301783024420928.png"
                label1="Health"
                label2="Insurance"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/insurance-premium-payment",
                    "Health Insurance",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139190/28166908026950857.png"
                label1="All Insurance"
                label2="Products"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/insurance-premium-payment",
                    "All Insurance Products",
                  )
                }
              />
            </View>
          </View>

          {/* --- 9. TRAVEL & TICKETS --- */}
          <Text style={styles.sectionTitle}>Travel & Tickets</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/wap/production/20260128/1769583668741.png"
                label1="Flight"
                label2="Tickets"
                onPress={() =>
                  openWebView(
                    "https://tickets.paytm.com/flights",
                    "Flight Tickets",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/wap/production/20260128/1769583668464.png"
                label1="Bus"
                label2="Tickets"
                onPress={() =>
                  openWebView("https://tickets.paytm.com/bus", "Bus Tickets")
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/wap/production/20260128/1769583668110.png"
                label1="Train"
                label2="Tickets"
                onPress={() =>
                  openWebView(
                    "https://tickets.paytm.com/trains",
                    "Train Tickets",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3240139/2244974996361726.png"
                label1="Hotel"
                label2="Booking"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/r/clubs-association-payment",
                    "Club & Association",
                  )
                }
              />
            </View>
            <View style={[styles.rowStart, { marginTop: 12 }]}>
              <PillSmall
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852461/4300869065089385.png"
                text="Metro Tickets"
                onPress={() =>
                  openWebView("https://paytm.com/metro", "Metro Tickets")
                }
              />
              <PillSmall
                uri="https://assetscdn1.paytm.com/images/wap/production/20260128/1769583668741.png"
                text="Track Flight Status"
                style={{ marginLeft: 12 }}
                onPress={() =>
                  openWebView(
                    "https://paytm.com/flight-status",
                    "Flight Status",
                  )
                }
              />
            </View>
          </View>

          {/* --- 10. DEALS & OFFERS --- */}
          <Text style={styles.sectionTitle}>Deals & Offers</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTSZfRbilr89NVDR1YrdZzuHoiJu51kPAC12mMDVRdfgQ&s=10"
                label1="Gift"
                label2="Vouchers"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/support/rewards-cashback/paytm-gift-cards-a-guide-to-buying-and-gifting-vouchers-from-top-brands",
                    "Gift Vouchers",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSzSiG_BMreXmAAMVTaVxs9DzVA7EGK9f7ZdUcTTM1ugA&s=10"
                label1="Claim"
                label2="Deals"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/offer/open-app-win-up-to-75",
                    "Claim Deals",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpQxHRzQN3evgTtB8toAPJ9Yy4iYeV0EmLfwGwSI4VAg&s=10"
                label1="Game"
                label2="Center"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/offer/invite-your-friends-to-play-games",
                    "Game Center",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139191/36896695838480386.png"
                label1="Cashback"
                label2="& Offers"
                onPress={() =>
                  openWebView("https://paytm.com/offers", "Cashback & Offers")
                }
              />
            </View>
          </View>

          {/* --- 11. PAYTM PAYMENTS BANK --- */}
          <Text style={styles.sectionTitle}>Paytm Payments Bank</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTdZJZyT_WLOijniHZ7Z_7W6ZzDGgWzTJAmI0FsfEj1XQ&s=10"
                label1="Bank"
                label2="Account"
                onPress={() =>
                  openWebView(
                    "https://www.paytm.bank.in/",
                    "Paytm Payments Bank",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmRs9Dvy7z0klYe1gne2H-kMcKRzicYHcEaMGm-1M4ZQ&s=10"
                label1="Savings"
                label2="Account"
                onPress={() =>
                  openWebView(
                    "https://www.paytm.bank.in/savings-account/",
                    "Savings Account",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRktBTm9xj1m2TEAgPq9gxiiFHNGWrrU30GtbZ4mT4IGA&s=10"
                label1="Fixed"
                label2="Deposit"
                onPress={() =>
                  openWebView(
                    "https://www.paytm.bank.in/fixed-deposit/",
                    "Fixed Deposit",
                  )
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQzrKewxhLXfznJDYMHqXFhGUJXh-dqs6Q4wOU9udr6ow&s=10"
                label1="Digital"
                label2="Debit Card"
                onPress={() =>
                  openWebView(
                    "https://www.paytm.bank.in/debit-card/",
                    "Digital Debit Card",
                  )
                }
              />
            </View>
          </View>

          {/* --- 12. FREE TOOLS --- */}
          <Text style={styles.sectionTitle}>Free Tools</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139280/4301801179843778.png"
                label1="Check Your"
                label2="Credit Score"
                onPress={() =>
                  openWebView(
                    "https://credit-score.lending.paytm.com/",
                    "Check Credit Score",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/852473/36897106278224582.png"
                label1="Set Gold"
                label2="Price Alerts"
                onPress={() =>
                  openWebView(
                    "https://www.paytmmoney.com/blog/price-alerts-on-paytm-money-never-miss-the-right-moment-to-trade/",
                    "Set Gold Price Alerts",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139230/36897583849249232.png"
                label1="Track Your"
                label2="Spends"
                onPress={() =>
                  openWebView(
                    "https://paytm.com/balance-history",
                    "Track Your Spends",
                  )
                }
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139199/24466700722093.png"
                label1="Check PNR"
                label2="Status"
                onPress={() =>
                  openWebView(
                    "https://tickets.paytm.com/trains/pnr-status",
                    "Check PNR Status",
                  )
                }
              />
            </View>
          </View>

          {/* --- 13. DO MORE WITH PAYTM --- */}
          <Text style={styles.sectionTitle}>Do More with Paytm</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3139191/36896695838480386.png"
                label1="Claim"
                label2="Deals"
                onPress={() =>
                  openWebView("https://paytm.com/offers", "Claim Deals")
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRtRcQDu5m8BTLe5LT3Q4mPz0A9WnJp9rWazzjXJSgm_w&s=10"
                label1="Scan QR"
                label2="Pay"
                onPress={() => router.push("/qr")}
              />
              <ImageIcon
                uri="https://assetscdn1.paytm.com/images/catalog/view_item/3179319/36886901834673050.png"
                label1="View All"
                label2="Services"
                onPress={() =>
                  openWebView("https://paytm.com/all", "All Services")
                }
              />
              <ImageIcon
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzDNKNjGWqnGLy9pnEwwlNbvMZou2Xfap2jWI8GqYugw&s=10"
                label1="Paytm"
                label2="Wallet"
                onPress={() =>
                  openWebView("https://paytm.com/wallet", "Paytm Wallet")
                }
              />
            </View>
          </View>

          {/* --- 14. PROMOTED --- */}
          <Text style={styles.sectionTitle}>Promoted Brands</Text>
          <View style={styles.card}>
            <View style={styles.gridRow}>
              <BrandBox
                label="Flipkart"
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSPmTPqlHJAqy2bZ17t_YF1pc9pBmqt_2z7L-AfLRBmoA&s=10"
                url="https://www.flipkart.com"
              />
              <BrandBox
                label="AJIO"
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUTkd6xiL7gJ3oDVVgN3svjPWqXmGiSDVpfU3RhH7nRg&s=10"
                url="https://www.ajio.com"
              />
              <BrandBox
                label="GIVA"
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS0BmGi-04-Qf8aDo4FeggZaesghELbQxwe1nA7N3_QAQ&s=10"
                url="https://www.giva.co"
              />
              <BrandBox
                label="Jio Saavn"
                uri="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR1lBcin0KMxfzqEANcSZW1VrlDQ9mB3XesKm0vtmZEC1v2b9QbVUL7D0XE&s=10"
                url="https://www.jiosaavn.com"
              />
            </View>
          </View>

          {/* --- 15. YOU ❤️ PAYTM --- */}
          <TouchableOpacity
            style={styles.footerCard}
            onPress={() =>
              Linking.openURL("https://paytm.com/offer/refer-steps")
            }
          >
            <Text style={styles.footerText}>
              You <Text style={{ color: "#FF3D00" }}>❤️</Text> Paytm
            </Text>
            <Text style={styles.footerSubtext}>
              Your friends are going to love us too!
            </Text>
            <View style={styles.referBtn}>
              <Text style={styles.referText}>Refer & Win up to ₹200 →</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>

        {/* --- FLOATING SCAN QR BUTTON --- */}
        <FloatingScanButton visible={scanBtnVisible} />
      </SafeAreaView>
    </View>
  );
}

// ==========================================
// 3. HELPER COMPONENTS
// ==========================================

const UPIIcon = ({
  icon,
  label1,
  label2,
  onPress,
}: {
  icon: any;
  label1: string;
  label2: string;
  onPress?: any;
}) => (
  <TouchableOpacity onPress={onPress} style={styles.upiGridItem}>
    <View style={styles.upiBlueCircle}>
      <MaterialIcons name={icon} size={26} color="#FFFF" />
    </View>
    <Text style={styles.gridLabel}>{label1}</Text>
    <Text style={styles.gridLabel}>{label2}</Text>
  </TouchableOpacity>
);

const ImageIcon = ({
  uri,
  icon,
  label1,
  label2,
  onPress,
}: {
  uri?: string;
  icon?: any;
  label1: string;
  label2: string;
  onPress?: any;
}) => (
  <TouchableOpacity onPress={onPress} style={styles.gridItem}>
    {uri ? (
      <Image source={{ uri }} style={styles.imageIconStyle} />
    ) : (
      <MaterialIcons
        name={icon}
        size={32}
        color="#00BAF2"
        style={{ marginBottom: 10 }}
      />
    )}
    <Text style={styles.gridLabel}>{label1}</Text>
    <Text style={styles.gridLabel}>{label2}</Text>
  </TouchableOpacity>
);

const PillBtn = ({ uri, text }: { uri?: string; text: string }) => (
  <TouchableOpacity style={styles.pillBtn}>
    {uri ? (
      <Image
        source={{ uri }}
        style={{ width: 18, height: 18, resizeMode: "contain" }}
      />
    ) : (
      <MaterialIcons name="card-giftcard" size={18} color="#002970" />
    )}
    <Text style={styles.pillBtnText}>{text}</Text>
  </TouchableOpacity>
);

const PillSmall = ({
  uri,
  icon,
  text,
  style,
  onPress,
}: {
  uri?: string;
  icon?: any;
  text: string;
  style?: any;
  onPress?: any;
}) => (
  <TouchableOpacity onPress={onPress} style={[styles.pillSmall, style]}>
    {uri ? (
      <Image
        source={{ uri }}
        style={{ width: 18, height: 18, resizeMode: "contain" }}
      />
    ) : (
      <MaterialIcons name={icon} size={18} color="#002970" />
    )}
    <Text style={styles.pillSmallText}>{text}</Text>
  </TouchableOpacity>
);

const BrandBox = ({
  label,
  uri,
  url,
}: {
  label: string;
  uri: string;
  url: string;
}) => (
  <TouchableOpacity
    onPress={() => Linking.openURL(url)}
    style={styles.gridItem}
  >
    <View style={styles.brandBox}>
      <Image source={{ uri }} style={styles.brandIconImage} />
    </View>
    <Text style={styles.brandLabel}>{label}</Text>
  </TouchableOpacity>
);

// ==========================================
// 4. STYLES
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    resizeMode: "cover",
  },
  logoContainer: {
    flex: 1,
    marginLeft: 10,
  },
  logoImage: {
    width: 130,
    height: 75,
    resizeMode: "contain",
    alignSelf: "flex-start",
  },
  headerIcons: { flexDirection: "row", alignItems: "center" },

  // ✅ INCREASED: Section title text size (18 → 22)
  sectionTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1C2126",
    marginHorizontal: 20,
    marginBottom: 10,
    marginTop: 20,
    fontFamily: "System",
    letterSpacing: -0.3,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 20,
    marginHorizontal: 16,
    marginBottom: 12,
  },

  // ✅ UPI container WITHOUT white background
  upiContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
    paddingVertical: 12,
  },

  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  // ✅ INCREASED: Card section title text size (17 → 20)
  cardSectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1C2126",
    fontFamily: "System",
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#00BAF2",
    fontFamily: "System",
  },

  gridRow: { flexDirection: "row", justifyContent: "space-between" },
  gridItem: { alignItems: "center", width: "25%" },

  // ✅ UPI grid row with proper spacing
  upiGridRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },

  // ✅ UPI grid item with proper width
  upiGridItem: {
    alignItems: "center",
    width: "22%",
  },

  // ✅ UPI blue circle WITH WHITE BORDER and BLUE FILL
  upiBlueCircle: {
    width: 60,
    height: 60,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "#004299",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  blueCircle: {
    width: 52,
    height: 52,
    backgroundColor: "#004299",
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  imageIconStyle: {
    width: 40,
    height: 40,
    marginBottom: 10,
    resizeMode: "contain",
  },
  gridLabel: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    color: "#4B5563",
    lineHeight: 16,
    fontFamily: "System",
  },
  // ✅ INCREASED: Split container card sizes
  splitContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    marginTop: 4,
  },
  splitLeftCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 22,
    marginRight: 6,
    justifyContent: "space-between",
  },
  splitRightContainer: {
    flex: 1,
    marginLeft: 6,
    justifyContent: "space-between",
  },
  splitRightCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
  },

  // ✅ INCREASED: Split card title text size (16 → 18)
  splitCardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1C2126",
    fontFamily: "System",
  },
  splitCardSubtext: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 18,
    marginTop: 8,
    fontFamily: "System",
  },

  // ✅ INCREASED: Split small title text size (14 → 16)
  splitSmallTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1C2126",
    marginLeft: 12,
    fontFamily: "System",
  },

  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 10,
  },
  pillBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1C2126",
    marginLeft: 8,
    fontFamily: "System",
  },
  rowStart: { flexDirection: "row", paddingHorizontal: 0 },
  pillSmall: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  pillSmallText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4B5563",
    marginLeft: 8,
    fontFamily: "System",
  },

  // ✅ INCREASED: Banner size (130 → 170)
  bannerContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    overflow: "hidden",
    height: 170,
    position: "relative",
  },
  bannerImage: {
    width: width - 32,
    height: "100%",
    resizeMode: "cover",
  },
  carouselIndicatorContainer: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  carouselIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.4)",
    marginHorizontal: 4,
  },
  carouselIndicatorActive: {
    backgroundColor: "#FFFFFF",
    width: 16,
  },

  brandBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    overflow: "hidden",
  },
  brandIconImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },
  brandLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
    fontFamily: "System",
  },

  footerCard: {
    padding: 28,
    alignItems: "center",
  },
  footerText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1C2126",
    fontFamily: "System",
  },
  footerSubtext: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 6,
    marginBottom: 16,
    fontFamily: "System",
  },
  referBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  referText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#00BAF2",
    fontFamily: "System",
  },

  // ✅ UPDATED: Floating Scan QR Button without shadow
  floatingBtnWrapper: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    zIndex: 9999,
  },
  floatingTouchable: {
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: "#1E68E5",
    overflow: "hidden",
  },
  floatingBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 14,
    minWidth: 210,
    height: 56,
    borderRadius: 30,
  },
  qrIconBg: {
    padding: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 8,
    marginRight: 12,
  },
  floatingText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  // ✅ Notification Badge Styles
  bellContainer: {
    position: "relative",
    padding: 4,
    marginLeft: 20,
  },
  badgeContainer: {
    position: "absolute",
    top: -2,
    right: -4,
    backgroundColor: "#D32F2F",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#F5F7FA",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
    paddingHorizontal: 4,
  },
  criticalBadgeContainer: {
    position: "absolute",
    top: -6,
    right: -12,
    backgroundColor: "#FF5722",
    borderRadius: 10,
    width: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#F5F7FA",
  },
  criticalBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
  },
});
