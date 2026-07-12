import AsyncStorage from "@react-native-async-storage/async-storage";

// ---------- Balance ----------

const BALANCE_KEY = "NOVAPAY_BALANCE";

export async function getBalance() {
  const balance = await AsyncStorage.getItem(BALANCE_KEY);

  if (balance === null) {
    await AsyncStorage.setItem(BALANCE_KEY, "50000");
    return 50000;
  }

  return Number(balance);
}

export async function updateBalance(newBalance: number) {
  await AsyncStorage.setItem(BALANCE_KEY, newBalance.toString());
}

// ---------- Transactions ----------

const HISTORY_KEY = "NOVAPAY_HISTORY";

export async function saveTransaction(txn: any) {
  const data = await AsyncStorage.getItem(HISTORY_KEY);

  const history = data ? JSON.parse(data) : [];

  history.unshift(txn);

  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export async function getHistory() {
  const data = await AsyncStorage.getItem(HISTORY_KEY);

  return data ? JSON.parse(data) : [];
}

export async function clearHistory() {
  await AsyncStorage.removeItem(HISTORY_KEY);
}
