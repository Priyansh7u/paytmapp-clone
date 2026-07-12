import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function UpiPinScreen() {
  const router = useRouter();

  const { merchantName, upiId, amount } = useLocalSearchParams<{
    merchantName: string;
    upiId: string;
    amount: string;
  }>();

  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const CORRECT_PIN = "668466";

  const handlePress = (digit: string) => {
    if (loading) return;

    if (pin.length >= 6) return;

    const newPin = pin + digit;
    setPin(newPin);

    if (newPin.length === 6) {
      verifyPin(newPin);
    }
  };

  const verifyPin = (enteredPin: string) => {
    if (enteredPin !== CORRECT_PIN) {
      setTimeout(() => {
        Alert.alert("Wrong UPI PIN", "Please try again.");
        setPin("");
      }, 200);

      return;
    }

    setLoading(true);

    setTimeout(() => {
      const txnId = "TXN" + Date.now() + Math.floor(Math.random() * 100000);

      router.replace({
        pathname: "/success",
        params: {
          merchantName,
          upiId,
          amount,
          txnId,
        },
      });
    }, 2000);
  };

  const backspace = () => {
    if (loading) return;

    setPin((prev) => prev.slice(0, -1));
  };

  const Key = ({ value }: { value: string }) => (
    <TouchableOpacity style={styles.key} onPress={() => handlePress(value)}>
      <Text style={styles.keyText}>{value}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter UPI PIN</Text>

      <Text style={styles.merchant}>{merchantName}</Text>

      <Text style={styles.amount}>₹{amount}</Text>

      <View style={styles.pinContainer}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View
            key={i}
            style={[styles.dot, pin.length > i && styles.activeDot]}
          />
        ))}
      </View>

      {loading ? (
        <>
          <ActivityIndicator size="large" color="#0057FF" />
          <Text style={styles.processing}>Processing Payment...</Text>
        </>
      ) : (
        <>
          <View style={styles.row}>
            <Key value="1" />
            <Key value="2" />
            <Key value="3" />
          </View>

          <View style={styles.row}>
            <Key value="4" />
            <Key value="5" />
            <Key value="6" />
          </View>

          <View style={styles.row}>
            <Key value="7" />
            <Key value="8" />
            <Key value="9" />
          </View>

          <View style={styles.row}>
            <View style={styles.key} />

            <Key value="0" />

            <TouchableOpacity style={styles.key} onPress={backspace}>
              <Text style={styles.keyText}>⌫</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    padding: 20,
  },

  title: {
    fontSize: 30,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
  },

  merchant: {
    textAlign: "center",
    fontSize: 20,
    fontWeight: "600",
  },

  amount: {
    textAlign: "center",
    fontSize: 42,
    fontWeight: "700",
    marginVertical: 25,
  },

  pinContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 35,
  },

  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#999",
    marginHorizontal: 8,
  },

  activeDot: {
    backgroundColor: "#0057FF",
    borderColor: "#0057FF",
  },

  processing: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 18,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    marginVertical: 10,
  },

  key: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: "#F2F2F2",
    justifyContent: "center",
    alignItems: "center",
  },

  keyText: {
    fontSize: 28,
    fontWeight: "600",
  },
});
