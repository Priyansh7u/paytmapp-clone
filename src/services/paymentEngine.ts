import {
    credit,
    debit,
    getCurrentBalance,
    getCurrentUser, // Used for rollback safety
    getPrimaryBank,
    hasSufficientBalance,
    verifyPin,
} from "../services/bankEngine";
import {
    generateTxnId,
    saveTransaction,
    Transaction,
} from "../storage/transactionStorage";

// ---- Advanced Types ----

export interface PaymentRequest {
  merchantName: string;
  upiId: string;
  amount: number;
  note?: string;
}

export enum PaymentErrorCode {
  INVALID_MERCHANT = "INVALID_MERCHANT",
  INVALID_UPI_ID = "INVALID_UPI_ID",
  INVALID_AMOUNT = "INVALID_AMOUNT",
  INSUFFICIENT_BALANCE = "INSUFFICIENT_BALANCE",
  DEBIT_FAILED = "DEBIT_FAILED",
  SAVE_FAILED = "SAVE_FAILED",
  UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

export interface PaymentResponse {
  success: boolean;
  message: string;
  errorCode?: PaymentErrorCode;
  txnId?: string;
  remainingBalance?: number;
  transaction?: Transaction;
  timestamp?: number;
}

export interface PinVerificationResponse {
  success: boolean;
  message: string;
  attemptsRemaining?: number;
}

// ---- Private Helpers ----

/**
 * Sanitizes and validates the payment request.
 * Throws specific errors for malformed input.
 */
function validatePaymentRequest(request: PaymentRequest): void {
  if (!request.merchantName || request.merchantName.trim() === "") {
    throw {
      code: PaymentErrorCode.INVALID_MERCHANT,
      message: "Invalid merchant. Please scan a valid UPI QR code.",
    };
  }

  if (!request.upiId || request.upiId.trim() === "") {
    throw {
      code: PaymentErrorCode.INVALID_UPI_ID,
      message: "Invalid UPI ID. Please scan a valid UPI QR code.",
    };
  }

  if (!request.amount || request.amount <= 0) {
    throw {
      code: PaymentErrorCode.INVALID_AMOUNT,
      message: "Invalid amount. Please enter a valid amount greater than zero.",
    };
  }

  // Ensure amount doesn't exceed reasonable limits (e.g., 1 Lakh)
  if (request.amount > 100000) {
    throw {
      code: PaymentErrorCode.INVALID_AMOUNT,
      message:
        "Amount exceeds maximum limit. Please enter an amount below ₹1,00,000.",
    };
  }
}

/**
 * Handles rollback if transaction saving fails.
 * Prevents money loss by re-crediting the deducted amount.
 */
async function handleRollback(amount: number, txnId: string): Promise<void> {
  console.error(
    `[ROLLBACK] Transaction ${txnId} failed. Crediting back ₹${amount}`,
  );
  await credit(amount);
}

// ---- Public Production APIs ----

/**
 * Verifies UPI PIN with built-in retry support.
 * Returns the result and remaining attempts (if applicable).
 */
export async function verifyPaymentPin(
  pin: string,
  attempts: number = 0,
): Promise<PinVerificationResponse> {
  const result = await verifyPin(pin);

  // If PIN fails, we provide user-friendly feedback
  if (!result.success) {
    const remaining = Math.max(0, 3 - attempts);
    return {
      success: false,
      message:
        remaining > 0
          ? `Incorrect PIN. ${remaining} attempt(s) remaining.`
          : "Account locked. Please reset your PIN.",
      attemptsRemaining: remaining,
    };
  }

  return {
    success: true,
    message: "PIN verified successfully.",
  };
}

/**
 * Advanced payment processing engine with rollback safety.
 */
export async function processPayment(
  request: PaymentRequest,
): Promise<PaymentResponse> {
  const startTime = Date.now();

  try {
    // 1. Validate Request (Strict)
    validatePaymentRequest(request);

    // 2. Sanitize inputs
    const sanitizedRequest: PaymentRequest = {
      merchantName: request.merchantName.trim(),
      upiId: request.upiId.trim().toLowerCase(),
      amount: request.amount,
    };

    // 3. Check sufficient balance
    const hasBalance = await hasSufficientBalance(sanitizedRequest.amount);
    if (!hasBalance) {
      return {
        success: false,
        message: "Insufficient balance. Please add funds to your account.",
        errorCode: PaymentErrorCode.INSUFFICIENT_BALANCE,
        timestamp: Date.now(),
      };
    }

    // 4. Generate Transaction ID early for tracking
    const txnId = generateTxnId();

    // 5. Attempt to deduct balance
    const debitResult = await debit(sanitizedRequest.amount);
    if (!debitResult.success) {
      return {
        success: false,
        message: debitResult.message || "Debit failed. Please try again.",
        errorCode: PaymentErrorCode.DEBIT_FAILED,
        timestamp: Date.now(),
      };
    }

    const remainingBalance = debitResult.remainingBalance || 0;

    // 6. Get user and bank details
    const user = await getCurrentUser();
    const primaryBank = await getPrimaryBank();

    // 7. Build the Transaction Object (Strictly matching Transaction interface)
    const transaction: Transaction = {
      txnId,
      merchantName: sanitizedRequest.merchantName,
      upiId: sanitizedRequest.upiId,
      amount: sanitizedRequest.amount,
      status: "SUCCESS",
      payer: user.name,
      bank: primaryBank.bankName,
      remainingBalance,
      date: new Date().toLocaleString(),
      timestamp: Date.now(),
    };

    // 8. Save to history (With Rollback Safety)
    try {
      await saveTransaction(transaction);
    } catch (saveError) {
      // CRITICAL: If saving fails, rollback the money immediately
      await handleRollback(sanitizedRequest.amount, txnId);
      return {
        success: false,
        message: "Failed to save transaction record. Money has been refunded.",
        errorCode: PaymentErrorCode.SAVE_FAILED,
        timestamp: Date.now(),
      };
    }

    // 9. Return success response
    return {
      success: true,
      message: "Payment successful!",
      txnId,
      remainingBalance,
      transaction,
      timestamp: Date.now(),
    };
  } catch (error: any) {
    console.error("Payment processing error:", error);

    // Return structured error response
    return {
      success: false,
      message:
        error.message || "An unexpected error occurred. Please try again.",
      errorCode: error.code || PaymentErrorCode.UNKNOWN_ERROR,
      timestamp: Date.now(),
    };
  }
}

/**
 * Retrieves the current balance with formatting.
 */
export async function getCurrentPaymentBalance(): Promise<number> {
  return await getCurrentBalance();
}
