import { MaterialIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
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
import { getTransactions } from "../storage/transactionStorage";
import { Contact, DUMMY_CONTACTS } from "../utils/dummyContacts";

// --- Define Types for suggestion items ---
interface SuggestionItem {
  id: string;
  name: string;
  initials?: string;
  icon?: React.ComponentProps<typeof MaterialIcons>["name"];
  color: string;
  upiId?: string;
  phone?: string;
}

// --- Dynamic color palette for avatars ---
const AVATAR_COLORS = [
  "#B2EBF2",
  "#FFCDD2",
  "#C8E6C9",
  "#E1BEE7",
  "#DCEDC8",
  "#FFF9C4",
  "#FFE0B2",
  "#D7CCC8",
  "#F0F4C3",
  "#B3E5FC",
  "#F8BBD0",
  "#C5CAE9",
];

const getAvatarColor = (name: string): string => {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getInitials = (name: string): string => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
};

// --- Name Lookup Functions ---
const findNameByUpiId = (upiId: string): Contact | null => {
  if (!upiId) return null;

  // Search in DUMMY_CONTACTS
  const contact = DUMMY_CONTACTS.find(
    (c) => c.upiId?.toLowerCase() === upiId.toLowerCase(),
  );
  return contact || null;
};

const findNameByPhoneNumber = (phoneNumber: string): Contact | null => {
  if (!phoneNumber) return null;

  // Clean the phone number
  const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, "");

  // Search in DUMMY_CONTACTS
  const contact = DUMMY_CONTACTS.find(
    (c) => c.phone?.replace(/[\s\-\(\)]/g, "") === cleanPhone,
  );
  return contact || null;
};

const getPersonNameFromInput = (
  input: string,
): { name: string; contact: Contact | null } => {
  const trimmed = input.trim();

  // Check if it's a UPI ID
  const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
  if (upiRegex.test(trimmed)) {
    const contact = findNameByUpiId(trimmed);
    if (contact) {
      return { name: contact.name, contact };
    }
    // Extract name from UPI ID (common patterns: name@bank, firstname.lastname@bank)
    const upiName = trimmed.split("@")[0];
    const formattedName = upiName
      .replace(/[._-]/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
    return { name: formattedName, contact: null };
  }

  // Check if it's a phone number
  const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
  if (phoneRegex.test(trimmed.replace(/[\s-]/g, ""))) {
    const contact = findNameByPhoneNumber(trimmed);
    if (contact) {
      return { name: contact.name, contact };
    }
    return { name: trimmed, contact: null };
  }

  return { name: trimmed, contact: null };
};

export default function PayAnyoneScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recentPayments, setRecentPayments] = useState<Contact[]>([]);
  const [dynamicSuggestions, setDynamicSuggestions] = useState<
    SuggestionItem[]
  >([]);

  // --- Load Data ---
  const loadData = useCallback(async () => {
    try {
      const favs = await getFavourites();
      setFavourites(favs || []);

      const recents = await getRecentPaymentsFromHistory();
      setRecentPayments(recents || []);

      // Generate dynamic suggestions from transactions and contacts
      const transactions = await getTransactions();
      const suggestionSet = new Map<string, SuggestionItem>();

      // Add recent transaction contacts to suggestions
      if (transactions && transactions.length > 0) {
        const recentTxns = transactions.slice(0, 8);
        recentTxns.forEach((txn) => {
          const name = txn.merchantName || "Unknown";
          if (!suggestionSet.has(name)) {
            suggestionSet.set(name, {
              id: `txn_${txn.txnId}`,
              name: name.length > 12 ? name.substring(0, 12) + "..." : name,
              initials: getInitials(name),
              color: getAvatarColor(name),
              upiId: txn.upiId,
            });
          }
        });
      }

      // Add favourite contacts to suggestions
      if (DUMMY_CONTACTS && DUMMY_CONTACTS.length > 0) {
        const favContacts = DUMMY_CONTACTS.filter((c) =>
          (favs || []).includes(c.id),
        ).slice(0, 4);

        favContacts.forEach((contact) => {
          if (!suggestionSet.has(contact.name)) {
            suggestionSet.set(contact.name, {
              id: `fav_${contact.id}`,
              name:
                contact.name.length > 12
                  ? contact.name.substring(0, 12) + "..."
                  : contact.name,
              initials: getInitials(contact.name),
              color: getAvatarColor(contact.name),
              upiId: contact.upiId,
              phone: contact.phone,
            });
          }
        });
      }

      // Add recent contact entries
      if (recents && recents.length > 0) {
        recents.slice(0, 4).forEach((contact) => {
          if (!suggestionSet.has(contact.name)) {
            suggestionSet.set(contact.name, {
              id: `recent_${contact.id}`,
              name:
                contact.name.length > 12
                  ? contact.name.substring(0, 12) + "..."
                  : contact.name,
              initials: getInitials(contact.name),
              color: getAvatarColor(contact.name),
              upiId: contact.upiId,
              phone: contact.phone,
            });
          }
        });
      }

      // Ensure we have at least some suggestions
      let suggestions = Array.from(suggestionSet.values()).slice(0, 8);

      // If fewer than 4 suggestions, add some from DUMMY_CONTACTS
      if (
        suggestions.length < 4 &&
        DUMMY_CONTACTS &&
        DUMMY_CONTACTS.length > 0
      ) {
        const additionalContacts = DUMMY_CONTACTS.filter(
          (c) => !suggestionSet.has(c.name),
        ).slice(0, 8 - suggestions.length);

        additionalContacts.forEach((contact) => {
          suggestions.push({
            id: `extra_${contact.id}`,
            name:
              contact.name.length > 12
                ? contact.name.substring(0, 12) + "..."
                : contact.name,
            initials: getInitials(contact.name),
            color: getAvatarColor(contact.name),
            upiId: contact.upiId,
            phone: contact.phone,
          });
        });
      }

      setDynamicSuggestions(suggestions);
    } catch (error) {
      console.error("Error loading pay anyone data:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  // --- Handle Favourite Toggle ---
  const handleToggleFavourite = async (contactId: string) => {
    await toggleFavourite(contactId);
    const favs = await getFavourites();
    setFavourites(favs || []);
  };

  // --- Handle Contact Press ---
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

  // --- Handle Suggestion Press ---
  const handleSuggestionPress = (item: SuggestionItem) => {
    if (item.upiId) {
      // Find matching contact from DUMMY_CONTACTS
      const matchingContact = DUMMY_CONTACTS.find(
        (c) => c.upiId === item.upiId || c.name === item.name,
      );

      if (matchingContact) {
        handleContactPress(matchingContact);
      } else {
        // Create a basic contact if no match found
        const contact: Contact = {
          id: item.id,
          name: item.name,
          upiId: item.upiId,
          phone: item.phone || "",
          bankName: "Unknown Bank",
        };
        handleContactPress(contact);
      }
    }
  };

  // --- Detect if input is a phone number ---
  const isPhoneNumber = useMemo(() => {
    const trimmed = searchQuery.trim();
    const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
    return phoneRegex.test(trimmed.replace(/[\s-]/g, ""));
  }, [searchQuery]);

  // --- Detect if input is a UPI ID ---
  const isUpiId = useMemo(() => {
    const trimmed = searchQuery.trim();
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
    return upiRegex.test(trimmed);
  }, [searchQuery]);

  // --- Get resolved name for direct payment ---
  const resolvedPersonInfo = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return getPersonNameFromInput(searchQuery);
  }, [searchQuery]);

  // --- Handle direct payment for phone number or UPI ID ---
  const handleDirectPayment = useCallback(() => {
    const trimmed = searchQuery.trim();
    const personInfo = getPersonNameFromInput(trimmed);

    if (isPhoneNumber) {
      router.push({
        pathname: "/payment",
        params: {
          merchantName: personInfo.name,
          upiId: "",
          amount: "",
          phoneNumber: trimmed,
        },
      });
    } else if (isUpiId) {
      router.push({
        pathname: "/payment",
        params: {
          merchantName: personInfo.name,
          upiId: trimmed,
          amount: "",
        },
      });
    }
  }, [searchQuery, isPhoneNumber, isUpiId]);

  // --- Search and Sorting Logic ---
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

  // --- Render Header Section ---
  const ListHeader = useCallback(() => {
    if (searchQuery.trim() !== "") return null;

    return (
      <View style={styles.headerScrollContent}>
        {/* Dynamic Suggestions Card */}
        {dynamicSuggestions.length > 0 && (
          <View style={styles.suggestionsCard}>
            <Text style={styles.sectionTitle}>Suggestions</Text>
            <View style={styles.suggestionsGrid}>
              {dynamicSuggestions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.suggestionItem}
                  onPress={() => handleSuggestionPress(item)}
                >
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
        )}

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
          <TouchableOpacity
            style={styles.bannerButton}
            onPress={() => router.push("/pocket-money" as any)}
          >
            <Text style={styles.bannerButtonText}>Try Now {">"}</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Payments Section */}
        <View style={styles.whiteBackgroundCard}>
          <Text style={styles.listSectionTitle}>Recent Payments</Text>
          {(recentPayments || []).length === 0 ? (
            <Text style={styles.emptyText}>No recent payments yet.</Text>
          ) : (
            recentPayments
              .slice(0, 5)
              .map((contact) => (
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
  }, [recentPayments, favourites, searchQuery, dynamicSuggestions]);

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
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <MaterialIcons name="close" size={20} color="#7F8C99" />
          </TouchableOpacity>
        )}
      </View>

      {/* --- Direct Payment Option for Phone/UPI with Name Resolution --- */}
      {(isPhoneNumber || isUpiId) && resolvedPersonInfo && (
        <View style={styles.directPaymentContainer}>
          <TouchableOpacity
            style={styles.directPaymentButton}
            onPress={handleDirectPayment}
          >
            <View style={styles.directPaymentIcon}>
              {/* Asset Image - Replace src with your online asset link */}
              <Image
                source={{
                  uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDpQ1oOgqV-At8wx8eMbo9sqrMz34hVIRF7cQZiAyGSA&s=10",
                }}
                style={styles.directPaymentIconImage}
                resizeMode="contain"
              />
              {/* Fallback text if image fails to load */}
              <Text style={styles.directPaymentIconFallback}>
                {isPhoneNumber ? "📱" : ""}
              </Text>
            </View>
            <View style={styles.directPaymentContent}>
              <Text style={styles.directPaymentTitle}>
                {isPhoneNumber ? "Pay to Phone Number" : "Pay to UPI ID"}
              </Text>
              <Text style={styles.directPaymentSubtitle}>
                {searchQuery.trim()}
              </Text>
              {resolvedPersonInfo.contact && (
                <View style={styles.resolvedNameContainer}>
                  <MaterialIcons name="person" size={14} color="#14AE5C" />
                  <Text style={styles.resolvedNameText}>
                    {resolvedPersonInfo.name}
                  </Text>
                </View>
              )}
              {!resolvedPersonInfo.contact &&
                resolvedPersonInfo.name !== searchQuery.trim() && (
                  <View style={styles.resolvedNameContainer}>
                    <MaterialIcons
                      name="person-outline"
                      size={14}
                      color="#5C82C1"
                    />
                    <Text style={styles.resolvedNameText}>
                      {resolvedPersonInfo.name}
                    </Text>
                  </View>
                )}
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
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

// --- Contact Card Component ---
const CustomContactCard = ({
  contact,
  isFavourite,
  onToggleFavourite,
  onPress,
}: any) => {
  if (!contact || !contact.name) return null;

  const avatarColor = getAvatarColor(contact.name);
  const initials = getInitials(contact.name);

  // Dynamic badge logic based on contact data
  const lowerName = contact.name.toLowerCase();
  const isBusiness =
    lowerName.includes("shop") ||
    lowerName.includes("store") ||
    lowerName.includes("mart");
  const isVerified = lowerName.includes("kumar") || contact.name.length > 10;

  // Get transaction history for this contact
  const [lastTransaction, setLastTransaction] = useState<any>(null);

  useEffect(() => {
    const loadLastTransaction = async () => {
      try {
        const transactions = await getTransactions();
        const contactTxns = transactions.filter(
          (txn) =>
            txn.upiId === contact.upiId || txn.merchantName === contact.name,
        );
        if (contactTxns.length > 0) {
          setLastTransaction(contactTxns[0]);
        }
      } catch (error) {
        // Silently fail
      }
    };
    loadLastTransaction();
  }, [contact.upiId, contact.name]);

  const isReceived =
    lastTransaction?.status === "SUCCESS" &&
    lastTransaction?.merchantName?.toLowerCase().includes("received");
  const lastAmount = lastTransaction ? lastTransaction.amount : null;
  const lastDate = lastTransaction?.date || "";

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
        {lastTransaction && (
          <View style={styles.historyRow}>
            <View
              style={[
                styles.historyIconCircle,
                { backgroundColor: isReceived ? "#14AE5C" : "#008A52" },
              ]}
            >
              <MaterialIcons
                name={(isReceived ? "call-received" : "call-made") as any}
                size={10}
                color="#FFF"
              />
            </View>
            <Text style={styles.historyText}>
              {isReceived
                ? `₹${lastAmount} Received on ${lastDate}`
                : `₹${lastAmount} Sent on ${lastDate}`}
            </Text>
          </View>
        )}
        {!lastTransaction && (
          <Text style={styles.historyText}>No recent transactions</Text>
        )}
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
    backgroundColor: "#FFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  directPaymentIconImage: {
    width: 32,
    height: 32,
  },
  directPaymentIconFallback: {
    fontSize: 24,
    position: "absolute",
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
  resolvedNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  resolvedNameText: {
    fontSize: 13,
    color: "#14AE5C",
    fontWeight: "500",
    marginLeft: 4,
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
