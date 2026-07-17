import AsyncStorage from "@react-native-async-storage/async-storage";

const BALANCE_KEY = "NOVAPAY_BALANCE";
const HISTORY_KEY = "NOVAPAY_HISTORY";

export interface Transaction {
  txnId: string;
  merchantName: string;
  upiId: string;
  amount: number;
  status: "SUCCESS" | "FAILED";
  payer: string;
  bank: string;
  remainingBalance: number;
  date: string;
}

const DEFAULT_BALANCE = 50000;

// ----------------------------
// Balance
// ----------------------------

export async function initializeStorage() {
  const balance = await AsyncStorage.getItem(BALANCE_KEY);

  if (balance === null) {
    await AsyncStorage.setItem(BALANCE_KEY, DEFAULT_BALANCE.toString());
  }

  const history = await AsyncStorage.getItem(HISTORY_KEY);

  if (history === null) {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([]));
  }
}

export async function getBalance(): Promise<number> {
  await initializeStorage();

  const value = await AsyncStorage.getItem(BALANCE_KEY);

  return Number(value);
}

export async function updateBalance(balance: number) {
  await AsyncStorage.setItem(BALANCE_KEY, balance.toString());
}

// ----------------------------
// History
// ----------------------------

export async function getTransactions(): Promise<Transaction[]> {
  await initializeStorage();

  const data = await AsyncStorage.getItem(HISTORY_KEY);

  if (!data) return [];

  return JSON.parse(data);
}

export async function saveTransaction(transaction: Transaction) {
  const history = await getTransactions();

  history.unshift(transaction);

  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export async function clearHistory() {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([]));
}

// ----------------------------
// Reset
// ----------------------------

export async function resetApp() {
  await AsyncStorage.removeItem(BALANCE_KEY);
  await AsyncStorage.removeItem(HISTORY_KEY);

  await initializeStorage();
}

// ----------------------------
// TXN ID Generator
// ----------------------------

export function generateTxnId() {
  return "TXN" + Date.now() + Math.floor(Math.random() * 100000);
}
