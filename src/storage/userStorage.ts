import AsyncStorage from "@react-native-async-storage/async-storage";

const USER_KEY = "NOVAPAY_USER";

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  isPrimary: boolean;
}

export interface User {
  id: string;
  name: string;
  mobile: string;
  upiId: string;
  profilePhotoUri: string | null;
  upiPin: string;
  defaultBank: BankAccount;
  linkedBanks: BankAccount[];
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_USER: User = {
  id: "user_1",
  name: "GOGOBHAIYA",
  mobile: "+919876543210",
  upiId: "GOGOBHAIYA@paytm",
  profilePhotoUri: null,
  upiPin: "668466",
  defaultBank: {
    id: "bank_1",
    bankName: "Union Bank of India",
    accountNumber: "XXXXXX2354",
    ifscCode: "SBIN0001234",
    upiId: "GOGOBHAIYA@paytm",
    isPrimary: true,
  },
  linkedBanks: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

/**
 * Retrieves the user profile from AsyncStorage.
 * If no data exists, initializes and saves the default user.
 */
export async function getUser(): Promise<User> {
  try {
    const stored = await AsyncStorage.getItem(USER_KEY);
    if (stored) {
      return JSON.parse(stored) as User;
    }
    await saveUser(DEFAULT_USER);
    return DEFAULT_USER;
  } catch (error) {
    console.error("Error retrieving user:", error);
    return DEFAULT_USER;
  }
}

/**
 * Saves the full user object to AsyncStorage.
 */
export async function saveUser(user: User): Promise<void> {
  try {
    const updatedUser = {
      ...user,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
  } catch (error) {
    console.error("Error saving user:", error);
  }
}

/**
 * Partially updates specific fields of the user profile.
 */
export async function updateUser(
  updates: Partial<Omit<User, "id" | "createdAt" | "updatedAt">>,
): Promise<void> {
  try {
    const currentUser = await getUser();
    const updatedUser = {
      ...currentUser,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    await saveUser(updatedUser);
  } catch (error) {
    console.error("Error updating user:", error);
  }
}

/**
 * Changes the user's UPI PIN.
 */
export async function changePin(
  newPin: string,
  oldPin?: string,
): Promise<boolean> {
  try {
    const currentUser = await getUser();
    if (oldPin && currentUser.upiPin !== oldPin) {
      return false;
    }
    currentUser.upiPin = newPin;
    currentUser.updatedAt = new Date().toISOString();
    await saveUser(currentUser);
    return true;
  } catch (error) {
    console.error("Error changing PIN:", error);
    return false;
  }
}

/**
 * Links a new bank account to the user's profile.
 */
export async function linkBank(newBank: BankAccount): Promise<boolean> {
  try {
    const currentUser = await getUser();
    const exists = currentUser.linkedBanks.some(
      (bank) =>
        bank.id === newBank.id || bank.accountNumber === newBank.accountNumber,
    );
    if (exists) return false;
    currentUser.linkedBanks.push(newBank);
    currentUser.updatedAt = new Date().toISOString();
    await saveUser(currentUser);
    return true;
  } catch (error) {
    console.error("Error linking bank:", error);
    return false;
  }
}

/**
 * Unlinks a bank account from the user's profile using its ID.
 * Prevents unlinking the default primary bank.
 */
export async function unlinkBank(bankId: string): Promise<boolean> {
  try {
    const currentUser = await getUser();
    if (currentUser.defaultBank.id === bankId) return false;
    const initialLength = currentUser.linkedBanks.length;
    currentUser.linkedBanks = currentUser.linkedBanks.filter(
      (bank) => bank.id !== bankId,
    );
    if (currentUser.linkedBanks.length === initialLength) return false;
    currentUser.updatedAt = new Date().toISOString();
    await saveUser(currentUser);
    return true;
  } catch (error) {
    console.error("Error unlinking bank:", error);
    return false;
  }
}

/**
 * Retrieves all linked bank accounts plus the default bank.
 */
export async function getAllBanks(): Promise<BankAccount[]> {
  const user = await getUser();
  return [user.defaultBank, ...user.linkedBanks];
}

/**
 * Retrieves the user's primary bank account.
 */
export async function getPrimaryBank(): Promise<BankAccount> {
  const user = await getUser();
  return user.defaultBank;
}

/**
 * Sets a new bank account as the primary bank.
 */
export async function setPrimaryBank(bankId: string): Promise<boolean> {
  try {
    const user = await getUser();
    if (user.defaultBank.id === bankId) return true;
    const bankIndex = user.linkedBanks.findIndex((bank) => bank.id === bankId);
    if (bankIndex === -1) return false;
    user.defaultBank.isPrimary = false;
    const newPrimaryBank = user.linkedBanks[bankIndex];
    newPrimaryBank.isPrimary = true;
    user.linkedBanks.splice(bankIndex, 1);
    user.linkedBanks.push(user.defaultBank);
    user.defaultBank = newPrimaryBank;
    user.updatedAt = new Date().toISOString();
    await saveUser(user);
    return true;
  } catch (error) {
    console.error("Error setting primary bank:", error);
    return false;
  }
}

/**
 * Retrieves a bank account by its unique ID.
 */
export async function getBankById(bankId: string): Promise<BankAccount | null> {
  try {
    const allBanks = await getAllBanks();
    return allBanks.find((bank) => bank.id === bankId) || null;
  } catch (error) {
    console.error("Error fetching bank by ID:", error);
    return null;
  }
}

/**
 * Checks if a bank account exists by its ID.
 */
export async function bankExists(bankId: string): Promise<boolean> {
  try {
    const bank = await getBankById(bankId);
    return bank !== null;
  } catch (error) {
    return false;
  }
}

/**
 * Updates the user's profile photo URI.
 */
export async function updateProfilePhoto(uri: string | null): Promise<void> {
  try {
    await updateUser({ profilePhotoUri: uri });
  } catch (error) {
    console.error("Error updating profile photo:", error);
  }
}

/**
 * Updates the user's mobile number.
 * Validates Indian mobile number format.
 * Throws an error if validation fails.
 */
export async function updateMobile(number: string): Promise<void> {
  // 1. Remove any whitespace
  const trimmedNumber = number.trim();

  // 2. Regex for valid Indian mobile numbers (10 digits, starts with 6,7,8,9)
  const mobileRegex = /^[6-9]\d{9}$/;

  if (!mobileRegex.test(trimmedNumber)) {
    throw new Error(
      "Invalid mobile number. Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
    );
  }

  try {
    await updateUser({ mobile: trimmedNumber });
  } catch (error) {
    console.error("Error updating mobile number:", error);
    throw new Error("Failed to update mobile number due to a storage error.");
  }
}

/**
 * Updates the user's display name.
 * Trims whitespace and validates minimum length.
 * Throws an error if validation fails.
 */
export async function updateName(name: string): Promise<void> {
  // 1. Trim whitespace
  const trimmedName = name.trim();

  // 2. Minimum length check
  if (trimmedName.length < 3) {
    throw new Error("Invalid name. Name must be at least 3 characters long.");
  }

  try {
    await updateUser({ name: trimmedName });
  } catch (error) {
    console.error("Error updating name:", error);
    throw new Error("Failed to update name due to a storage error.");
  }
}
