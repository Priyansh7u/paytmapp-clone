import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Contact } from "../utils/dummyContacts";

interface ContactCardProps {
  contact: Contact;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  onPress: () => void;
  isRecent?: boolean;
}

export const ContactCard: React.FC<ContactCardProps> = ({
  contact,
  isFavourite,
  onToggleFavourite,
  onPress,
  isRecent,
}) => {
  // ✅ FIX: Safe check for undefined contact or name
  const safeName = contact?.name || "Unknown";
  const initial = safeName.charAt(0).toUpperCase();

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.leftSection}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.infoContainer}>
          <Text style={styles.name}>{safeName}</Text>
          <Text style={styles.upiId}>{contact.upiId}</Text>
          {isRecent && <Text style={styles.recentBadge}>Recent</Text>}
        </View>
      </View>

      <TouchableOpacity style={styles.favBtn} onPress={onToggleFavourite}>
        <MaterialIcons
          name={isFavourite ? "star" : "star-border"}
          size={24}
          color={isFavourite ? "#F5A623" : "#9CA3AF"}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#E8F0FE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#00BAF2",
  },
  infoContainer: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1C2126",
  },
  upiId: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },
  recentBadge: {
    fontSize: 10,
    color: "#00BAF2",
    fontWeight: "700",
    marginTop: 4,
    backgroundColor: "#F0FBFF",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: "flex-start",
  },
  favBtn: {
    padding: 4,
  },
});
