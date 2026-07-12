import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    StatusBar,
    TextInput,
    Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialIcons } from '@expo/vector-icons';

export default function PaymentScreen() {
  const router = useRouter();

  const { merchantName, upiId, amount, note, currency } = useLocalSearchParams<{
    merchantName: string;
    upiId: string;
    amount: string;
    note: string;
    currency: string;
  }>();

  const [enteredAmount, setEnteredAmount] = useState(amount || "");
  const [message, setMessage] = useState("");
  const [showMessageInput, setShowMessageInput] = useState(false);

  // --- YOUR EXACT LOGIC, COMPLETELY UNTOUCHED ---
  const handleContinue = () => {
    const finalAmount = Number(enteredAmount);

    if (isNaN(finalAmount) || finalAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }

    router.push({
      pathname: "/upi-pin",
      params: {
        merchantName,
        upiId,
        amount: finalAmount.toString(),
        note: message || note || "",
        currency,
      },
    });
  };

  // --- EXACT CUSTOM NUMPAD LOGIC ---
  const renderKey = (value: string | number, isBluePlus: boolean = false) => {
    if (value === 'backspace') {
      return (
        <TouchableOpacity 
          key="backspace" 
          style={styles.key} 
          onPress={() => setEnteredAmount(prev => prev.slice(0, -1))}
        >
          <MaterialIcons name="backspace" size={24} color="#000" />
        </TouchableOpacity>
      );
    }

    if (isBluePlus) {
      return (
        <TouchableOpacity 
          key="plus" 
          style={[styles.key, { backgroundColor: 'transparent' }]} 
          onPress={() => setEnteredAmount(prev => prev + '+')}
        >
          <Text style={styles.bluePlusText}>+</Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity 
        key={value} 
        style={styles.key} 
        onPress={() => {
          if (enteredAmount === '0' && value !== '.') {
            setEnteredAmount(value.toString());
          } else {
            setEnteredAmount(prev => prev + value.toString());
          }
        }}
      >
        <Text style={styles.keyText}>{value}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* --- TOP HEADER (LOGO REMOVED) --- */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={26} color="#000" />
        </TouchableOpacity>
      </View>

      {/* --- AMOUNT DISPLAY (FIXED ALIGNMENT) --- */}
      <View style={styles.amountContainer}>
        <Text style={styles.currencySymbol}>₹</Text>
        <Text style={styles.amountText}>{enteredAmount || '0'}</Text>
      </View>

      {/* --- ADD MESSAGE BUTTON (NOW WORKING) --- */}
      {!showMessageInput ? (
        <TouchableOpacity 
          style={styles.messageBtn} 
          onPress={() => setShowMessageInput(true)}
        >
          <Text style={styles.messageBtnText}>+ Add Message</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.messageInputContainer}>
          <TextInput 
            style={styles.messageInput} 
            placeholder="Enter note for payment..."
            value={message}
            onChangeText={setMessage}
            autoFocus
          />
          <TouchableOpacity onPress={() => setShowMessageInput(false)}>
            <Text style={styles.messageClose}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* --- PROCEED BUTTON (LOGIC INTACT) --- */}
      <TouchableOpacity style={styles.proceedBtn} onPress={handleContinue}>
        <Text style={styles.proceedText}>Proceed</Text>
      </TouchableOpacity>

      {/* --- PERFECT CUSTOM NUMPAD (NEVER OUT OF BOX) --- */}
      <View style={styles.keypad}>
        <View style={styles.row}>{renderKey(1)}{renderKey(2)}{renderKey(3)}</View>
        <View style={styles.row}>{renderKey(4)}{renderKey(5)}{renderKey(6)}</View>
        <View style={styles.row}>{renderKey(7)}{renderKey(8)}{renderKey(9)}</View>
        <View style={styles.row}>
          <View style={{ width: '25%', alignItems: 'center' }}>{renderKey('+', true)}</View>
          <View style={{ width: '25%', alignItems: 'center' }}>{renderKey('.')}</View>
          <View style={{ width: '25%', alignItems: 'center' }}>{renderKey(0)}</View>
          <View style={{ width: '25%', alignItems: 'center' }}>{renderKey('backspace')}</View>
        </View>
      </View>
    </SafeAreaView>
  );
}

// --- EXACT STYLES FROM SCREENSHOT ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 30 : 10,
  },

  // HEADER (LOGO REMOVED)
  header: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  backBtn: {
    padding: 5,
  },

  // AMOUNT
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 60,
    marginBottom: 20,
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: '400',
    color: '#C0C0C0',
    marginRight: 6,
  },
  amountText: {
    fontSize: 70,
    fontWeight: '400',
    color: '#C0C0C0',
  },

  // MESSAGE
  messageBtn: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
    borderRadius: 25,
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginTop: 5,
    marginBottom: 25,
  },
  messageBtnText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  messageInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '80%',
    backgroundColor: '#F5F5F5',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 5,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#00BFFF',
  },
  messageInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  messageClose: {
    fontSize: 16,
    color: '#666',
    fontWeight: 'bold',
    paddingHorizontal: 10,
  },

  // PROCEED BUTTON
  proceedBtn: {
    width: '90%',
    backgroundColor: '#00BFFF',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginBottom: 25,
  },
  proceedText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 18,
  },

  // KEYPAD (PERFECT LAYOUT - NEVER OUT OF BOX)
  keypad: {
    width: '100%',
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  key: {
    width: '30%',   // Exact 30% ensures buttons never go out of box
    height: 65,
    backgroundColor: '#F2F2F2',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: {
    fontSize: 28,
    fontWeight: '500',
    color: '#111',
  },
  bluePlusText: {
    color: '#007BFF',
    fontSize: 34,
    fontWeight: '300',
  },
});