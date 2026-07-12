import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function SuccessScreen() {
  const router = useRouter();

  const { merchantName, amount, upiId, txnId } = useLocalSearchParams<{
    merchantName: string;
    amount: string;
    upiId: string;
    txnId: string;
  }>();

  const date = new Date();

  return (
    <View style={styles.container}>
      <View style={styles.tick}>
        <Text style={styles.tickText}>✓</Text>
      </View>

      <Text style={styles.success}>Payment Successful</Text>

      <Text style={styles.amount}>₹ {amount}</Text>

      <View style={styles.card}>
        <Row title="Merchant" value={merchantName} />

        <Row title="UPI ID" value={upiId} />

        <Row title="Transaction ID" value={txnId} />

        <Row title="Status" value="SUCCESS" />

        <Row title="Date" value={date.toLocaleString()} />
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => router.replace("/")}
      >
        <Text style={styles.buttonText}>Done</Text>
      </TouchableOpacity>
    </View>
  );
}

function Row({ title, value }: { title: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.left}>{title}</Text>

      <Text style={styles.right}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 20,
    justifyContent: "center",
  },

  tick: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#14AE5C",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
  },

  tickText: {
    fontSize: 70,
    color: "#fff",
    fontWeight: "700",
  },

  success: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 25,
  },

  amount: {
    fontSize: 45,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 15,
    marginBottom: 30,
  },

  card: {
    backgroundColor: "#F6F6F6",
    padding: 18,
    borderRadius: 15,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 12,
  },

  left: {
    color: "#777",
    fontSize: 15,
  },

  right: {
    fontSize: 16,
    fontWeight: "600",
    maxWidth: "65%",
    textAlign: "right",
  },

  button: {
    marginTop: 40,
    backgroundColor: "#0057FF",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
});
