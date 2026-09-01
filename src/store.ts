export interface Transaction {
  txnId: string;
  merchantName: string;
  upiId: string;
  amount: number;
  status: "SUCCESS" | "FAILED";
  date: string;
}

export interface User {
  name: string;
  upiId: string;
  bank: string;
  accountNumber: string;
  balance: number;
  upiPin: string;
}

export const currentUser: User = {
  name: "GOGOBHAIYA",
  upiId: "GOGOBHAIYA@paytm",
  bank: "State Bank of India",
  accountNumber: "XXXXXX2354",
  balance: 50000,
  upiPin: "668466",
};

export const transactions: Transaction[] = [];
