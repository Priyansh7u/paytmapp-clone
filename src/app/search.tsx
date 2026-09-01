import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    FlatList,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// --- Imports from your project ---
import {
    getFavourites,
    getRecentPaymentsFromHistory,
    toggleFavourite,
} from "../storage/payAnyoneStorage";
import { Contact, DUMMY_CONTACTS } from "../utils/dummyContacts";

// --- Define Types to satisfy strict TypeScript icon mapping ---
interface SuggestionItem {
  id: string;
  name: string;
  initials?: string;
  icon?: React.ComponentProps<typeof MaterialIcons>["name"];
  color: string;
}

// --- Static Data to clone the 'Suggestions' UI exactly ---
const SUGGESTIONS: SuggestionItem[] = [
  { id: "s1", name: "Savi\nKundu", initials: "SK", color: "#B2EBF2" },
  { id: "s2", name: "vivek", initials: "V", color: "#FFCDD2" },
  { id: "s3", name: "Kuldeep\nKumar", initials: "KK", color: "#C8E6C9" },
  { id: "s4", name: "Mukul", icon: "storefront", color: "#E0F7FA" },
  { id: "s5", name: "Harsh Chaudhary", initials: "HC", color: "#E6EE9C" },
  { id: "s6", name: "Ayan Mishra", initials: "AM", color: "#FFEBEE" },
  { id: "s7", name: "Nitesh\nDalal", initials: "ND", color: "#E1BEE7" },
  { id: "s8", name: "Harshit\nDalal", initials: "HD", color: "#F3E5F5" },
];

export default function PayAnyoneScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recentPayments, setRecentPayments] = useState<Contact[]>([]);

  // --- Load Data (Defensive fallback to empty arrays to prevent 'length' error) ---
  const loadData = useCallback(async () => {
    const favs = await getFavourites();
    setFavourites(favs || []);

    const recents = await getRecentPaymentsFromHistory();
    setRecentPayments(recents || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --- Handle Favourite Toggle (Unchanged) ---
  const handleToggleFavourite = async (contactId: string) => {
    await toggleFavourite(contactId);
    const favs = await getFavourites();
    setFavourites(favs || []);
  };

  // --- Handle Contact Press (Unchanged) ---
  const handleContactPress = (contact: Contact) => {
    router.push({
      pathname: "/payment",
      params: {
        merchantName: contact.name,
        upiId: contact.upiId,
        amount: "",
      },
    });
  };

  // --- Detect if input is a phone number ---
  const isPhoneNumber = useMemo(() => {
    const trimmed = searchQuery.trim();
    // Match Indian phone numbers (10 digits, optionally with +91 or 0 prefix)
    const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
    return phoneRegex.test(trimmed.replace(/[\s-]/g, ""));
  }, [searchQuery]);

  // --- Detect if input is a UPI ID ---
  const isUpiId = useMemo(() => {
    const trimmed = searchQuery.trim();
    // Match UPI IDs (username@bank or username@upi)
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
    return upiRegex.test(trimmed);
  }, [searchQuery]);

  // --- Handle direct payment for phone number or UPI ID ---
  const handleDirectPayment = useCallback(() => {
    const trimmed = searchQuery.trim();

    if (isPhoneNumber) {
      // Navigate to payment with phone number
      router.push({
        pathname: "/payment",
        params: {
          merchantName: trimmed,
          upiId: "", // Phone number doesn't have UPI ID
          amount: "",
          phoneNumber: trimmed,
        },
      });
    } else if (isUpiId) {
      // Navigate to payment with UPI ID
      router.push({
        pathname: "/payment",
        params: {
          merchantName: trimmed.split("@")[0], // Use username part as name
          upiId: trimmed,
          amount: "",
        },
      });
    }
  }, [searchQuery, isPhoneNumber, isUpiId]);

  // --- Search and Sorting Logic (With Safe Fallbacks) ---
  const filteredContacts = useMemo(() => {
    const lowerQuery = searchQuery.toLowerCase().trim();

    let results = (DUMMY_CONTACTS || []).filter((contact) => {
      if (!contact) return false;
      if (lowerQuery === "") return true;

      const nameMatch =
        contact.name?.toLowerCase().includes(lowerQuery) || false;
      const upiMatch =
        contact.upiId?.toLowerCase().includes(lowerQuery) || false;
      const phoneMatch =
        contact.phone?.toLowerCase().includes(lowerQuery) || false;

      return nameMatch || upiMatch || phoneMatch;
    });

    results.sort((a, b) => {
      const aFav = (favourites || []).includes(a.id);
      const bFav = (favourites || []).includes(b.id);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;

      const aRecent = (recentPayments || []).some((r) => r.upiId === a.upiId);
      const bRecent = (recentPayments || []).some((r) => r.upiId === b.upiId);
      if (aRecent && !bRecent) return -1;
      if (!aRecent && bRecent) return 1;

      return (a.name || "").localeCompare(b.name || "");
    });

    return results;
  }, [searchQuery, favourites, recentPayments]);

  // --- Render Header Section (Visually Cloned) ---
  const ListHeader = useCallback(() => {
    if (searchQuery.trim() !== "") return null;

    return (
      <View style={styles.headerScrollContent}>
        {/* Suggestions Card */}
        <View style={styles.suggestionsCard}>
          <Text style={styles.sectionTitle}>Suggestions</Text>
          <View style={styles.suggestionsGrid}>
            {SUGGESTIONS.map((item) => (
              <TouchableOpacity key={item.id} style={styles.suggestionItem}>
                <View
                  style={[
                    styles.suggestionAvatar,
                    { backgroundColor: item.color },
                  ]}
                >
                  {item.icon ? (
                    <MaterialIcons
                      name={item.icon as any}
                      size={26}
                      color="#00796B"
                    />
                  ) : (
                    <Text style={styles.suggestionAvatarText}>
                      {item.initials}
                    </Text>
                  )}
                </View>
                <Text style={styles.suggestionText} numberOfLines={2}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Action Pills Container */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.pillsScroll}
          contentContainerStyle={styles.pillsContainer}
        >
          <TouchableOpacity style={styles.pill}>
            <MaterialIcons name="receipt-long" size={18} color="#5C82C1" />
            <Text style={styles.pillText}>Split Bills</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pill}>
            <MaterialIcons
              name="account-balance-wallet"
              size={18}
              color="#9E9E9E"
            />
            <Text style={styles.pillText}>Pocket Money</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pill}>
            <MaterialIcons name="event-note" size={18} color="#5C82C1" />
            <Text style={styles.pillText}>Monthly Rem...</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Promotional Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIconContainer}>
            <MaterialIcons name="call-split" size={20} color="#666" />
          </View>
          <Text style={styles.bannerText}>
            Split bills with your friends on{"\n"}Paytm
          </Text>
          <TouchableOpacity style={styles.bannerButton}>
            <Text style={styles.bannerButtonText}>Try Now {">"}</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Payments White Background Section */}
        <View style={styles.whiteBackgroundCard}>
          <Text style={styles.listSectionTitle}>Recent Payments</Text>
          {(recentPayments || []).length === 0 ? (
            <Text style={styles.emptyText}>No recent payments yet.</Text>
          ) : (
            recentPayments.map((contact) => (
              <CustomContactCard
                key={`recent_${contact.id}`}
                contact={contact}
                isFavourite={(favourites || []).includes(contact.id)}
                onToggleFavourite={() => handleToggleFavourite(contact.id)}
                onPress={() => handleContactPress(contact)}
              />
            ))
          )}
          <Text style={[styles.listSectionTitle, { marginTop: 16 }]}>
            All Contacts
          </Text>
        </View>
      </View>
    );
  }, [recentPayments, favourites, searchQuery]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7F9" />

      {/* --- Custom Header --- */}
      <View style={styles.headerTop}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <MaterialIcons name="arrow-back" size={24} color="#1C2126" />
        </TouchableOpacity>
        <Text style={styles.headerMainTitle}>Pay Anyone</Text>
        <Text style={styles.headerSubTitle}>Send money to any UPI app</Text>
      </View>

      {/* --- Search Bar --- */}
      <View style={styles.searchWrapper}>
        <MaterialIcons name="search" size={24} color="#5C82C1" />
        <TextInput
          style={styles.searchInput}
          placeholder="Enter Name, Number or UPI ID"
          placeholderTextColor="#7F8C99"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* --- Direct Payment Option for Phone/UPI --- */}
      {(isPhoneNumber || isUpiId) && (
        <View style={styles.directPaymentContainer}>
          <TouchableOpacity
            style={styles.directPaymentButton}
            onPress={handleDirectPayment}
          >
            <View style={styles.directPaymentIcon}>
              <MaterialIcons
                name={isPhoneNumber ? "phone" : "account-balance"}
                size={24}
                color="#5C82C1"
              />
            </View>
            <View style={styles.directPaymentContent}>
              <Text style={styles.directPaymentTitle}>
                {isPhoneNumber ? "Pay to Phone Number" : "Pay to UPI ID"}
              </Text>
              <Text style={styles.directPaymentSubtitle}>
                {searchQuery.trim()}
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#5C82C1" />
          </TouchableOpacity>
        </View>
      )}

      {/* --- Contact List --- */}
      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        renderItem={({ item }) => (
          <View style={styles.whiteListItemWrapper}>
            <CustomContactCard
              contact={item}
              isFavourite={(favourites || []).includes(item.id)}
              onToggleFavourite={() => handleToggleFavourite(item.id)}
              onPress={() => handleContactPress(item)}
            />
          </View>
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

// --- Inline Component for Pixel-Perfect List Items (With safety fallbacks to block undefined crashes) ---
const CustomContactCard = ({
  contact,
  isFavourite,
  onToggleFavourite,
  onPress,
}: any) => {
  if (!contact || !contact.name) return null;

  const bgColors = [
    "#B2EBF2",
    "#FFCDD2",
    "#C8E6C9",
    "#E1BEE7",
    "#DCEDC8",
    "#FFF9C4",
  ];
  const colorIndex = contact.name.length % bgColors.length;
  const avatarColor = bgColors[colorIndex];

  const nameParts = contact.name.split(" ");
  const initials = nameParts
    .map((n: string) => n?.[0] || "")
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const lowerName = contact.name.toLowerCase();
  const isBusiness =
    lowerName.includes("garment") || contact.name.length % 3 === 0;
  const isVerified = lowerName.includes("kumar") || lowerName.includes("nitin");
  const isReceived = contact.name.length % 2 === 0;

  return (
    <TouchableOpacity
      style={styles.contactCardContainer}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.avatarWrapper}>
        <View
          style={[
            styles.avatarStyle,
            { backgroundColor: isBusiness ? "#FFF9C4" : avatarColor },
          ]}
        >
          {isBusiness ? (
            <MaterialIcons name="storefront" size={24} color="#555" />
          ) : (
            <Text style={styles.avatarInitials}>{initials}</Text>
          )}
        </View>
        {isBusiness && (
          <View style={styles.businessBadge}>
            <Text style={styles.businessBadgeText}>Business</Text>
          </View>
        )}
      </View>

      <View style={styles.contactCardBody}>
        <View style={styles.nameRow}>
          <Text style={styles.contactNameText}>{contact.name}</Text>
          {isVerified && (
            <MaterialIcons
              name="verified"
              size={14}
              color="#1D9BF0"
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
        <View style={styles.historyRow}>
          <View style={styles.historyIconCircle}>
            <MaterialIcons
              name={(isReceived ? "call-received" : "call-made") as any}
              size={10}
              color="#FFF"
            />
          </View>
          <Text style={styles.historyText}>
            {isReceived ? "300 Received on 29 Jun" : "150 Sent on 03 Jul"}
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.starButton} onPress={onToggleFavourite}>
        <MaterialIcons
          name={(isFavourite ? "star" : "star-border") as any}
          size={24}
          color={isFavourite ? "#F5A623" : "#BDBDBD"}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

// --- Stylesheet ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F9",
  },
  headerTop: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  backButton: {
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  headerMainTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#000",
  },
  headerSubTitle: {
    fontSize: 14,
    color: "#7F8C99",
    marginTop: 4,
    marginBottom: 20,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    marginHorizontal: 16,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: "#000",
  },
  // --- Direct Payment Styles ---
  directPaymentContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  directPaymentButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#5C82C1",
    borderStyle: "dashed",
  },
  directPaymentIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E8F0FE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  directPaymentContent: {
    flex: 1,
  },
  directPaymentTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  directPaymentSubtitle: {
    fontSize: 14,
    color: "#5C82C1",
    fontWeight: "500",
  },
  headerScrollContent: {
    backgroundColor: "#F5F7F9",
  },
  suggestionsCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    marginHorizontal: 16,
    padding: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 16,
  },
  suggestionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  suggestionItem: {
    width: "22%",
    alignItems: "center",
    marginBottom: 16,
  },
  suggestionAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  suggestionAvatarText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
  },
  suggestionText: {
    fontSize: 11,
    textAlign: "center",
    color: "#111",
    lineHeight: 14,
  },
  pillsScroll: {
    flexGrow: 0,
    marginBottom: 20,
  },
  pillsContainer: {
    paddingHorizontal: 16,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 12,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333",
    marginLeft: 8,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E4F4F1",
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 24,
  },
  bannerIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#000",
    lineHeight: 18,
  },
  bannerButton: {
    backgroundColor: "#FFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#D0EAE4",
  },
  bannerButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#3A6AB2",
  },
  whiteBackgroundCard: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  listSectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000",
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: "#6B7280",
    paddingBottom: 12,
  },
  listContent: {
    paddingBottom: 40,
  },
  whiteListItemWrapper: {
    backgroundColor: "#FFF",
    paddingHorizontal: 16,
  },

  // --- Contact Card Specific Styles ---
  contactCardContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    backgroundColor: "#FFF",
  },
  avatarWrapper: {
    position: "relative",
    marginRight: 16,
  },
  avatarStyle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111",
  },
  businessBadge: {
    position: "absolute",
    bottom: -6,
    alignSelf: "center",
    backgroundColor: "#FFF",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#E8E8E8",
  },
  businessBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#008A52",
  },
  contactCardBody: {
    flex: 1,
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  contactNameText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1A1A1A",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  historyIconCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#008A52",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 6,
  },
  historyText: {
    fontSize: 13,
    color: "#666",
  },
  starButton: {
    padding: 4,
  },
});
