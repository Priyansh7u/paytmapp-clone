import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Dimensions,
    Image,
    Linking,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

// FAQ Data
const FAQ_DATA = [
  {
    id: "1",
    question: "How do I send money to someone?",
    answer:
      "Open Paytm app, tap on 'Pay Anyone', enter the recipient's mobile number, UPI ID or scan their QR code. Enter the amount and confirm with your UPI PIN.",
  },
  {
    id: "2",
    question: "What is UPI and how does it work?",
    answer:
      "UPI (Unified Payments Interface) is a real-time payment system that allows you to transfer money between bank accounts instantly using a virtual payment address (UPI ID) without entering bank details.",
  },
  {
    id: "3",
    question: "How do I check my balance?",
    answer:
      "Go to 'Balance & History' from the home screen, tap on your bank account and enter your 6-digit UPI PIN to check your balance securely.",
  },
  {
    id: "4",
    question: "Is there a limit on UPI transactions?",
    answer:
      "Yes, UPI has a per-transaction limit of ₹1 Lakh. For new users, the first 24 hours limit is ₹5,000. Daily limits apply as per NPCI guidelines.",
  },
  {
    id: "5",
    question: "How do I change my UPI PIN?",
    answer:
      "Go to Profile → Settings → Change UPI PIN. You'll need your current PIN to set a new one. If you've forgotten it, you can reset using your debit card details.",
  },
  {
    id: "6",
    question:
      "What should I do if my transaction failed but money was deducted?",
    answer:
      "Don't worry! Failed transactions are automatically reversed within 3-5 business days. You can track the status in 'Balance & History' or raise a dispute in 'Help & Support'.",
  },
  {
    id: "7",
    question: "How to link a new bank account?",
    answer:
      "Go to Profile → Linked Banks → Add New Bank. Select your bank, verify your mobile number, and set up your UPI PIN. You can link multiple bank accounts to your Paytm app.",
  },
  {
    id: "8",
    question: "Is Paytm safe for transactions?",
    answer:
      "Yes! Paytm uses 128-bit SSL encryption, two-factor authentication, and follows RBI guidelines. Never share your UPI PIN, OTP, or passwords with anyone.",
  },
];

export default function HelpSupportScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [chatMessage, setChatMessage] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "1",
      text: "Hi! How can I help you today?",
      sender: "support",
      time: "10:00 AM",
    },
  ]);

  const toggleFAQ = (id: string) => {
    setExpandedFAQ(expandedFAQ === id ? null : id);
  };

  const handleSendMessage = () => {
    if (chatMessage.trim() === "") return;

    const newMessage = {
      id: Date.now().toString(),
      text: chatMessage,
      sender: "user",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages([...messages, newMessage]);
    setChatMessage("");

    // Auto-reply simulation
    setTimeout(() => {
      const autoReply = {
        id: (Date.now() + 1).toString(),
        text: "Thanks for your message! Our support team will get back to you shortly. Meanwhile, you can check our FAQs for immediate help.",
        sender: "support",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, autoReply]);
    }, 1500);
  };

  const handleCallSupport = () => {
    Linking.openURL("tel:01204456456");
  };

  const handleEmailSupport = () => {
    Linking.openURL("mailto:care@paytm.com");
  };

  const filteredFAQs = searchQuery
    ? FAQ_DATA.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : FAQ_DATA;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F7F9" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <MaterialIcons name="arrow-back" size={24} color="#1C2126" />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Help & Support</Text>
          <Text style={styles.headerSubtitle}>24x7 Customer Care</Text>
        </View>
        <TouchableOpacity
          style={styles.headerRightIcon}
          onPress={() => setShowChat(!showChat)}
        >
          <MaterialIcons name="headset-mic" size={24} color="#00BAF2" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <MaterialIcons name="search" size={24} color="#5C82C1" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search help articles..."
          placeholderTextColor="#7F8C99"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <MaterialIcons name="close" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {!showChat ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Quick Support Cards */}
          <View style={styles.quickSupportRow}>
            <TouchableOpacity
              style={styles.supportCard}
              onPress={handleCallSupport}
              activeOpacity={0.8}
            >
              <View
                style={[styles.supportIconBox, { backgroundColor: "#E3F2FD" }]}
              >
                <MaterialIcons name="phone" size={28} color="#00BAF2" />
              </View>
              <Text style={styles.supportCardTitle}>Call Us</Text>
              <Text style={styles.supportCardSub}></Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.supportCard}
              onPress={handleEmailSupport}
              activeOpacity={0.8}
            >
              <View
                style={[styles.supportIconBox, { backgroundColor: "#F3E5F5" }]}
              >
                <MaterialIcons name="email" size={28} color="#7B1FA2" />
              </View>
              <Text style={styles.supportCardTitle}>Email Us</Text>
              <Text style={styles.supportCardSub}></Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.supportCard}
              onPress={() => setShowChat(true)}
              activeOpacity={0.8}
            >
              <View
                style={[styles.supportIconBox, { backgroundColor: "#E8F5E9" }]}
              >
                <MaterialIcons name="chat" size={28} color="#2E7D32" />
              </View>
              <Text style={styles.supportCardTitle}>Live Chat</Text>
              <Text style={styles.supportCardSub}>Chat with us</Text>
            </TouchableOpacity>
          </View>

          {/* FAQs */}
          <View style={styles.faqSection}>
            <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
            {filteredFAQs.length === 0 ? (
              <View style={styles.noResults}>
                <MaterialIcons name="search-off" size={48} color="#BDBDBD" />
                <Text style={styles.noResultsText}>No FAQs found</Text>
                <Text style={styles.noResultsSub}>
                  Try different keywords or contact support
                </Text>
              </View>
            ) : (
              filteredFAQs.map((faq) => (
                <TouchableOpacity
                  key={faq.id}
                  style={styles.faqItem}
                  onPress={() => toggleFAQ(faq.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.faqHeader}>
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                    <MaterialIcons
                      name={
                        expandedFAQ === faq.id
                          ? "keyboard-arrow-up"
                          : "keyboard-arrow-down"
                      }
                      size={24}
                      color="#666"
                    />
                  </View>
                  {expandedFAQ === faq.id && (
                    <View style={styles.faqAnswerContainer}>
                      <View style={styles.faqDivider} />
                      <Text style={styles.faqAnswer}>{faq.answer}</Text>
                      <View style={styles.faqActions}>
                        <TouchableOpacity style={styles.faqActionBtn}>
                          <MaterialIcons
                            name="thumb-up"
                            size={16}
                            color="#666"
                          />
                          <Text style={styles.faqActionText}>Helpful</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.faqActionBtn}>
                          <MaterialIcons name="share" size={16} color="#666" />
                          <Text style={styles.faqActionText}>Share</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>

          {/* Still Need Help */}
          <View style={styles.needHelpCard}>
            <View style={styles.needHelpContent}>
              <MaterialIcons name="support-agent" size={40} color="#002970" />
              <Text style={styles.needHelpTitle}>Still need help?</Text>
              <Text style={styles.needHelpSub}>
                Our support team is available 24/7 to assist you with any issues
              </Text>
              <View style={styles.needHelpButtons}>
                <TouchableOpacity
                  style={styles.needHelpBtn}
                  onPress={handleCallSupport}
                >
                  <MaterialIcons name="phone" size={18} color="#FFF" />
                  <Text style={styles.needHelpBtnText}>Call Now</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.needHelpBtn, styles.needHelpBtnOutline]}
                  onPress={() => setShowChat(true)}
                >
                  <MaterialIcons name="chat" size={18} color="#00BAF2" />
                  <Text style={styles.needHelpBtnOutlineText}>Start Chat</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Image
              source={{
                uri: "https://i.ibb.co/hRkpptK4/images-removebg-preview.png",
              }}
              style={styles.footerLogo}
            />
            <Text style={styles.footerText}>
              © 2026-27 Paytm. All rights reserved.
            </Text>
            <View style={styles.footerLinks}>
              <TouchableOpacity>
                <Text style={styles.footerLink}>Privacy Policy</Text>
              </TouchableOpacity>
              <Text style={styles.footerDivider}>|</Text>
              <TouchableOpacity>
                <Text style={styles.footerLink}>Terms of Service</Text>
              </TouchableOpacity>
              <Text style={styles.footerDivider}>|</Text>
              <TouchableOpacity>
                <Text style={styles.footerLink}>Grievance Policy</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      ) : (
        /* Chat Interface */
        <View style={styles.chatContainer}>
          <View style={styles.chatHeader}>
            <TouchableOpacity onPress={() => setShowChat(false)}>
              <MaterialIcons name="arrow-back" size={24} color="#1C2126" />
            </TouchableOpacity>
            <View style={styles.chatHeaderInfo}>
              <View style={styles.chatAvatar}>
                <MaterialIcons name="support-agent" size={24} color="#00BAF2" />
              </View>
              <View>
                <Text style={styles.chatHeaderTitle}>Paytm Support</Text>
                <Text style={styles.chatHeaderSub}>
                  Online | Replies in few minutes
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleCallSupport}>
              <MaterialIcons name="phone" size={24} color="#00BAF2" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.chatMessages}
            contentContainerStyle={styles.chatMessagesContent}
          >
            <View style={styles.chatDate}>
              <Text style={styles.chatDateText}>Today</Text>
            </View>
            {messages.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.messageBubbleContainer,
                  msg.sender === "user"
                    ? styles.userMessageContainer
                    : styles.supportMessageContainer,
                ]}
              >
                {msg.sender === "support" && (
                  <View style={styles.messageAvatar}>
                    <MaterialIcons
                      name="support-agent"
                      size={16}
                      color="#00BAF2"
                    />
                  </View>
                )}
                <View
                  style={[
                    styles.messageBubble,
                    msg.sender === "user"
                      ? styles.userBubble
                      : styles.supportBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      msg.sender === "user"
                        ? styles.userMessageText
                        : styles.supportMessageText,
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text style={styles.messageTime}>{msg.time}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.chatInputContainer}>
            <TouchableOpacity style={styles.chatAttachment}>
              <MaterialIcons name="attach-file" size={24} color="#666" />
            </TouchableOpacity>
            <TextInput
              style={styles.chatInput}
              placeholder="Type your message..."
              placeholderTextColor="#999"
              value={chatMessage}
              onChangeText={setChatMessage}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.chatSendBtn,
                chatMessage.trim() && styles.chatSendBtnActive,
              ]}
              onPress={handleSendMessage}
              disabled={!chatMessage.trim()}
            >
              <MaterialIcons
                name="send"
                size={20}
                color={chatMessage.trim() ? "#FFF" : "#BDBDBD"}
              />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7F9",
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  backButton: {
    padding: 4,
  },
  headerTextContainer: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1C2126",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#7F8C99",
    marginTop: 2,
  },
  headerRightIcon: {
    padding: 4,
  },

  // Search
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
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

  scrollContent: {
    paddingBottom: 40,
  },

  // Quick Support Cards
  quickSupportRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 16,
  },
  supportCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  supportIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  supportCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1C2126",
    marginBottom: 4,
  },
  supportCardSub: {
    fontSize: 11,
    color: "#7F8C99",
    fontWeight: "500",
  },

  // FAQs
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1C2126",
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  faqSection: {
    marginTop: 8,
  },
  faqItem: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.02,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1C2126",
    flex: 1,
    marginRight: 8,
  },
  faqAnswerContainer: {
    marginTop: 12,
  },
  faqDivider: {
    height: 1,
    backgroundColor: "#F0F0F0",
    marginBottom: 12,
  },
  faqAnswer: {
    fontSize: 13,
    color: "#666",
    lineHeight: 20,
  },
  faqActions: {
    flexDirection: "row",
    marginTop: 12,
    gap: 16,
  },
  faqActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  faqActionText: {
    fontSize: 12,
    color: "#666",
  },

  // No Results
  noResults: {
    alignItems: "center",
    paddingVertical: 40,
  },
  noResultsText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginTop: 12,
  },
  noResultsSub: {
    fontSize: 13,
    color: "#999",
    marginTop: 4,
  },

  // Need Help Card
  needHelpCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 24,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  needHelpContent: {
    alignItems: "center",
  },
  needHelpTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1C2126",
    marginTop: 12,
  },
  needHelpSub: {
    fontSize: 13,
    color: "#666",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
  },
  needHelpButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  needHelpBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#002970",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  needHelpBtnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: "#00BAF2",
  },
  needHelpBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  needHelpBtnOutlineText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#00BAF2",
  },

  // Footer
  footer: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  footerLogo: {
    width: 80,
    height: 24,
    resizeMode: "contain",
    marginBottom: 12,
  },
  footerText: {
    fontSize: 12,
    color: "#999",
    marginBottom: 8,
  },
  footerLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  footerLink: {
    fontSize: 12,
    color: "#00BAF2",
    fontWeight: "500",
  },
  footerDivider: {
    fontSize: 12,
    color: "#CCC",
  },

  // Chat Interface
  chatContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    backgroundColor: "#FFFFFF",
  },
  chatHeaderInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginLeft: 12,
  },
  chatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  chatHeaderTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1C2126",
  },
  chatHeaderSub: {
    fontSize: 11,
    color: "#4CAF50",
    fontWeight: "500",
  },
  chatMessages: {
    flex: 1,
    backgroundColor: "#F5F7F9",
  },
  chatMessagesContent: {
    padding: 16,
  },
  chatDate: {
    alignItems: "center",
    marginBottom: 16,
  },
  chatDateText: {
    fontSize: 12,
    color: "#999",
    backgroundColor: "#E8EDF2",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  messageBubbleContainer: {
    flexDirection: "row",
    marginBottom: 16,
    alignItems: "flex-end",
  },
  userMessageContainer: {
    justifyContent: "flex-end",
  },
  supportMessageContainer: {
    justifyContent: "flex-start",
  },
  messageAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E3F2FD",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  messageBubble: {
    maxWidth: "75%",
    padding: 12,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: "#00BAF2",
    borderBottomRightRadius: 4,
  },
  supportBubble: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 4,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userMessageText: {
    color: "#FFFFFF",
  },
  supportMessageText: {
    color: "#1C2126",
  },
  messageTime: {
    fontSize: 10,
    color: "#999",
    marginTop: 4,
    alignSelf: "flex-end",
  },
  chatInputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
    gap: 8,
  },
  chatAttachment: {
    padding: 8,
  },
  chatInput: {
    flex: 1,
    backgroundColor: "#F5F7F9",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
    color: "#1C2126",
  },
  chatSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0F0F0",
    justifyContent: "center",
    alignItems: "center",
  },
  chatSendBtnActive: {
    backgroundColor: "#00BAF2",
  },
});
