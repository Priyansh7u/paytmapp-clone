import AsyncStorage from "@react-native-async-storage/async-storage";
import { getTransactions, Transaction } from "./transactionStorage";

const FAVOURITES_KEY = "NOVAPAY_FAVOURITES";

export interface Contact {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  bankName: string;
}

/**
 * Get the list of favourite contact IDs from AsyncStorage.
 */
export async function getFavourites(): Promise<string[]> {
  try {
    const data = await AsyncStorage.getItem(FAVOURITES_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Error reading favourites:", error);
    return [];
  }
}

/**
 * Toggle a contact as a favourite (Add if not present, remove if present).
 */
export async function toggleFavourite(contactId: string): Promise<boolean> {
  try {
    const favourites = await getFavourites();
    const index = favourites.indexOf(contactId);
    if (index > -1) {
      favourites.splice(index, 1);
    } else {
      favourites.push(contactId);
    }
    await AsyncStorage.setItem(FAVOURITES_KEY, JSON.stringify(favourites));
    return true;
  } catch (error) {
    console.error("Error toggling favourite:", error);
    return false;
  }
}

/**
 * Get the most recent transaction for each unique merchant from history.
 * Returns an array of unique contacts (merchants) based on latest activity.
 */
export async function getRecentPaymentsFromHistory(): Promise<Contact[]> {
  try {
    const history = await getTransactions();
    if (!history || history.length === 0) return [];

    const latestPerMerchant = new Map<string, Transaction>();

    // Loop through history (which is already sorted newest-first in your storage)
    for (const txn of history) {
      if (!latestPerMerchant.has(txn.merchantName)) {
        latestPerMerchant.set(txn.merchantName, txn);
      }
    }

    // Convert the Map values to Contacts
    const contacts: Contact[] = Array.from(latestPerMerchant.values()).map(
      (txn, index) => ({
        id: `recent_${index}`,
        name: txn.merchantName,
        phone: "", // Phone numbers aren't stored in transactions, leaving empty
        upiId: txn.upiId,
        bankName: txn.bank,
      }),
    );

    return contacts;
  } catch (error) {
    console.error("Error fetching recent payments:", error);
    return [];
  }
}
