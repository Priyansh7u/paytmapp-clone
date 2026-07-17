import AsyncStorage from "@react-native-async-storage/async-storage";

const BALANCE_KEY = "NOVAPAY_BALANCE";

export const INITIAL_BALANCE = 50000;

/**
 * Retrieves the current balance from AsyncStorage.
 * If no balance is stored, initializes it with the default value.
 */
export async function getBalance(): Promise<number> {
  try {
    const stored = await AsyncStorage.getItem(BALANCE_KEY);
    if (stored !== null) {
      const parsed = Number(stored);
      return isNaN(parsed) ? INITIAL_BALANCE : parsed;
    }
    // Initialize storage if empty
    await AsyncStorage.setItem(BALANCE_KEY, String(INITIAL_BALANCE));
    return INITIAL_BALANCE;
  } catch (error) {
    console.error("Error reading balance:", error);
    return INITIAL_BALANCE;
  }
}

/**
 * Directly sets the balance in AsyncStorage.
 * Prevents saving negative balances.
 */
export async function setBalance(newBalance: number): Promise<void> {
  if (newBalance < 0) {
    console.error("Cannot set balance to a negative value.");
    return;
  }
  try {
    await AsyncStorage.setItem(BALANCE_KEY, String(newBalance));
  } catch (error) {
    console.error("Error saving balance:", error);
  }
}

/**
 * Deducts an amount from the current balance.
 * Prevents balance from going negative.
 * Returns true if successful, false if insufficient balance.
 */
export async function deductBalance(amount: number): Promise<boolean> {
  if (amount <= 0) return false;

  const currentBalance = await getBalance();
  const newBalance = currentBalance - amount;

  if (newBalance < 0) return false;

  await setBalance(newBalance);
  return true;
}

/**
 * Adds an amount to the current balance.
 */
export async function addBalance(amount: number): Promise<boolean> {
  if (amount <= 0) return false;

  const currentBalance = await getBalance();
  await setBalance(currentBalance + amount);
  return true;
}

/**
 * Resets the balance to the initial default value.
 */
export async function resetBalance(): Promise<void> {
  await setBalance(INITIAL_BALANCE);
}
