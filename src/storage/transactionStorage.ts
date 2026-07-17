import AsyncStorage from "@react-native-async-storage/async-storage";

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
  timestamp: number;
  date: string;
  
  // NEW FIELDS (Optional for backward compatibility)
  utr?: string;
  accountNumber?: string;
  paymentMethod?: string;
  type?: "DEBIT" | "CREDIT";
  note?: string;
}

/**
 * Retrieves all transactions from AsyncStorage.
 * Returns an empty array if no data exists.
 * Latest transaction appears first (index 0).
 */
export async function getTransactions(): Promise<Transaction[]> {
  try {
    const data = await AsyncStorage.getItem(HISTORY_KEY);
    if (!data) return [];

    const parsed = JSON.parse(data) as Transaction[];
    return parsed;
  } catch (error) {
    console.error("Error reading transactions:", error);
    return [];
  }
}

/**
 * Saves a new transaction to the beginning of the history array.
 * The latest transaction will appear first in subsequent getTransactions() calls.
 */
export async function saveTransaction(transaction: Transaction): Promise<void> {
  try {
    const history = await getTransactions();

    // Add new transaction to the front of the array
    history.unshift(transaction);

    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (error) {
    console.error("Error saving transaction:", error);
  }
}

export async function searchTransactions(query: string) {
  const history = await getTransactions();

  return history.filter((txn) =>
    txn.merchantName.toLowerCase().includes(query.toLowerCase()),
  );
}

/**
 * Retrieves a single transaction by its unique transaction ID.
 * Returns undefined if not found.
 */
export async function getTransactionById(
  txnId: string,
): Promise<Transaction | undefined> {
  try {
    const history = await getTransactions();
    return history.find((txn) => txn.txnId === txnId);
  } catch (error) {
    console.error("Error fetching transaction by ID:", error);
    return undefined;
  }
}

/**
 * Deletes a single transaction by its unique transaction ID.
 * Returns true if successful, false if transaction not found or deletion failed.
 */
export async function deleteTransaction(txnId: string): Promise<boolean> {
  try {
    const history = await getTransactions();

    const filteredHistory = history.filter((txn) => txn.txnId !== txnId);

    if (filteredHistory.length === history.length) {
      // Transaction not found
      return false;
    }

    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(filteredHistory));
    return true;
  } catch (error) {
    console.error("Error deleting transaction:", error);
    return false;
  }
}

/**
 * Completely wipes the transaction history.
 */
export async function clearTransactions(): Promise<void> {
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([]));
  } catch (error) {
    console.error("Error clearing transactions:", error);
  }
}

/**
 * Retrieves the total count of stored transactions.
 */
export async function getTransactionCount(): Promise<number> {
  const history = await getTransactions();
  return history.length;
}

/**
 * Calculates the total sum of all successful transactions.
 */
export async function getTotalSpent(): Promise<number> {
  const history = await getTransactions();
  return history
    .filter((txn) => txn.status === "SUCCESS")
    .reduce((sum, txn) => sum + txn.amount, 0);
}

/**
 * Generates a unique transaction ID.
 * Format: TXN + Timestamp + Random 5-digit suffix
 */
export function generateTxnId(): string {
  const timestamp = Date.now();
  const randomSuffix = Math.floor(Math.random() * 90000) + 10000;
  return `TXN${timestamp}${randomSuffix}`;
}

/**
 * Generates a realistic 12-digit UTR number.
 * Format: 2-digit Bank Code + Date (YYMMDD) + 4-digit Random
 */
export function generateUTR(): string {
  const bankCode = String(Math.floor(Math.random() * 90) + 10); // 10-99
  const now = new Date();
  const dateCode = now.getFullYear().toString().slice(-2) + 
                   String(now.getMonth() + 1).padStart(2, '0') + 
                   String(now.getDate()).padStart(2, '0');
  const randomPart = String(Math.floor(Math.random() * 9000) + 1000);
  return `${bankCode}${dateCode}${randomPart}`;
}