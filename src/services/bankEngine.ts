import { getBalance, deductBalance, addBalance } from "../storage/balanceStorage";
import { getUser, getPrimaryBank as getStoredPrimaryBank, BankAccount, User } from "../storage/userStorage";

export interface BankResult {
  success: boolean;
  message: string;
}

export interface DebitResult extends BankResult {
  remainingBalance?: number;
}

/**
 * Verifies the provided UPI PIN against the stored user PIN.
 * Trims whitespace from the entered PIN before comparison.
 */
export async function verifyPin(pin: string): Promise<BankResult> {
  try {
    const user = await getUser();
    const trimmedPin = pin.trim();
    
    if (user.upiPin === trimmedPin) {
      return {
        success: true,
        message: "PIN verified successfully.",
      };
    }

    return {
      success: false,
      message: "Incorrect UPI PIN. Please try again.",
    };
  } catch (error) {
    console.error("Error verifying PIN:", error);
    return {
      success: false,
      message: "Unable to verify PIN at this time.",
    };
  }
}

/**
 * Retrieves the current available balance.
 * Returns the balance as a number.
 */
export async function getCurrentBalance(): Promise<number> {
  return await getBalance();
}

/**
 * Checks if the account has sufficient balance for a given amount.
 * Validates that amount is greater than zero.
 */
export async function hasSufficientBalance(amount: number): Promise<boolean> {
  try {
    if (amount <= 0) {
      return false;
    }
    
    const currentBalance = await getBalance();
    return currentBalance >= amount;
  } catch (error) {
    console.error("Error checking balance:", error);
    return false;
  }
}

/**
 * Attempts to deduct a specific amount from the user's balance.
 * Returns a DebitResult with remainingBalance if successful.
 */
export async function debit(amount: number): Promise<DebitResult> {
  try {
    if (amount <= 0) {
      return {
        success: false,
        message: "Debit amount must be greater than zero.",
      };
    }

    const hasBalance = await hasSufficientBalance(amount);
    if (!hasBalance) {
      return {
        success: false,
        message: "Insufficient balance to complete the transaction.",
      };
    }

    const success = await deductBalance(amount);
    if (!success) {
      return {
        success: false,
        message: "Failed to deduct balance due to a storage error.",
      };
    }

    const remainingBalance = await getBalance();
    return {
      success: true,
      message: "Balance deducted successfully.",
      remainingBalance,
    };
  } catch (error) {
    console.error("Error debiting balance:", error);
    return {
      success: false,
      message: "An unexpected error occurred during debit.",
    };
  }
}

/**
 * Attempts to credit a specific amount to the user's balance.
 * Returns a BankResult indicating success or failure.
 */
export async function credit(amount: number): Promise<BankResult> {
  try {
    if (amount <= 0) {
      return {
        success: false,
        message: "Credit amount must be greater than zero.",
      };
    }

    const success = await addBalance(amount);
    if (!success) {
      return {
        success: false,
        message: "Failed to credit balance due to a storage error.",
      };
    }

    return {
      success: true,
      message: "Balance credited successfully.",
    };
  } catch (error) {
    console.error("Error crediting balance:", error);
    return {
      success: false,
      message: "An unexpected error occurred during credit.",
    };
  }
}

/**
 * Retrieves the primary bank account associated with the user.
 * Returns the result from userStorage.
 */
export async function getPrimaryBank(): Promise<BankAccount> {
  return await getStoredPrimaryBank();
}

/**
 * Retrieves the current user profile.
 */
export async function getCurrentUser(): Promise<User> {
  return await getUser();
}