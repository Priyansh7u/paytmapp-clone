import { Transaction } from "../storage/transactionStorage";

export function formatAmount(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(amount >= 10000 ? 0 : 1)}K`;
  return `₹${amount}`;
}

export interface AnalyticsData {
  balance: number;
  thisMonth: {
    sent: number;
    received: number;
    netFlow: number;
    count: number;
    totalSpent: number;
    totalReceived: number;
  };
  lastMonth: {
    totalSpent: number;
    totalReceived: number;
  };
  weeklySpending: { day: string; amount: number; formatted: string }[];
  biggestSent: {
    amount: number;
    merchantName: string;
    date: string;
  } | null;
  frequentMerchant: {
    name: string;
    count: number;
  } | null;
  averageTransaction: number;
  successRate: {
    success: number;
    failed: number;
    percentage: number;
  };
  insights: string[];
  topCategories: { name: string; amount: number }[];
}

/**
 * Calculates all analytics from the transaction history.
 */
export function calculateAnalytics(
  transactions: Transaction[],
  currentBalance: number
): AnalyticsData {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const startOfMonth = new Date(currentYear, currentMonth, 1);
  const startOfLastMonth = new Date(currentYear, currentMonth - 1, 1);
  const endOfLastMonth = new Date(currentYear, currentMonth, 0);

  const isThisMonth = (ts: number) => {
    const d = new Date(ts);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  };

  const isLastMonth = (ts: number) => {
    const d = new Date(ts);
    return d >= startOfLastMonth && d <= endOfLastMonth;
  };

  // ✅ FIX: Detect transaction type (Without modifying Payment Engine)
  // If merchant contains "Add Money", it's a CREDIT. Otherwise it's DEBIT.
  const getType = (txn: Transaction): "DEBIT" | "CREDIT" => {
    if (txn.merchantName?.toLowerCase().includes("add money")) return "CREDIT";
    return "DEBIT";
  };

  const thisMonthTxns = transactions.filter((t) => isThisMonth(t.timestamp));
  const thisMonthSent = thisMonthTxns
    .filter((t) => t.status === "SUCCESS" && getType(t) === "DEBIT")
    .reduce((sum, t) => sum + t.amount, 0);
  const thisMonthReceived = thisMonthTxns
    .filter((t) => t.status === "SUCCESS" && getType(t) === "CREDIT")
    .reduce((sum, t) => sum + t.amount, 0);
  const thisMonthCount = thisMonthTxns.filter((t) => t.status === "SUCCESS").length;

  const weeklySpending: { day: string; amount: number; formatted: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayStr = date.toLocaleDateString("en-US", { weekday: "short" });

    const dayTotal = transactions
      .filter((t) => {
        const tDate = new Date(t.timestamp);
        return (
          tDate.getDate() === date.getDate() &&
          tDate.getMonth() === date.getMonth() &&
          tDate.getFullYear() === date.getFullYear() &&
          t.status === "SUCCESS" &&
          getType(t) === "DEBIT"
        );
      })
      .reduce((sum, t) => sum + t.amount, 0);

    weeklySpending.push({ 
      day: dayStr, 
      amount: dayTotal,
      formatted: formatAmount(dayTotal)
    });
  }

  const sentTxns = transactions
    .filter((t) => t.status === "SUCCESS" && getType(t) === "DEBIT")
    .sort((a, b) => b.amount - a.amount);
  const biggestSent = sentTxns.length > 0 ? sentTxns[0] : null;

  const merchantCount: Record<string, number> = {};
  transactions.forEach((t) => {
    if (t.status === "SUCCESS" && t.merchantName && getType(t) === "DEBIT") {
      merchantCount[t.merchantName] = (merchantCount[t.merchantName] || 0) + 1;
    }
  });
  let frequentMerchant = null;
  let maxCount = 0;
  for (const [name, count] of Object.entries(merchantCount)) {
    if (count > maxCount) {
      maxCount = count;
      frequentMerchant = { name, count };
    }
  }

  const successfulDebits = transactions.filter((t) => t.status === "SUCCESS" && getType(t) === "DEBIT");
  const totalAmount = successfulDebits.reduce((sum, t) => sum + t.amount, 0);
  const averageTransaction = successfulDebits.length > 0 ? totalAmount / successfulDebits.length : 0;

  const successCount = transactions.filter((t) => t.status === "SUCCESS").length;
  const failedCount = transactions.filter((t) => t.status === "FAILED").length;
  const total = successCount + failedCount;
  const successPercentage = total > 0 ? (successCount / total) * 100 : 0;

  const lastMonthSent = transactions
    .filter((t) => isLastMonth(t.timestamp) && t.status === "SUCCESS" && getType(t) === "DEBIT")
    .reduce((sum, t) => sum + t.amount, 0);
  const lastMonthReceived = transactions
    .filter((t) => isLastMonth(t.timestamp) && t.status === "SUCCESS" && getType(t) === "CREDIT")
    .reduce((sum, t) => sum + t.amount, 0);

  const insights: string[] = [];
  
  if (lastMonthSent > 0) {
    const percentChange = ((thisMonthSent - lastMonthSent) / lastMonthSent) * 100;
    if (percentChange > 0) {
      insights.push(`You spent ${Math.round(percentChange)}% more than last month.`);
    } else if (percentChange < 0) {
      insights.push(`You spent ${Math.round(Math.abs(percentChange))}% less than last month.`);
    } else {
      insights.push(`You spent exactly the same as last month.`);
    }
  }

  if (biggestSent) {
    const diffDays = Math.floor((Date.now() - biggestSent.timestamp) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) insights.push(`Your biggest payment was today.`);
    else if (diffDays === 1) insights.push(`Your biggest payment was yesterday.`);
    else insights.push(`Your biggest payment was ${diffDays} days ago.`);
  }

  if (thisMonthCount > 0) {
    insights.push(`You made ${thisMonthCount} successful payments this month.`);
  }

  if (thisMonthReceived > 0) {
    insights.push(`You received ₹${thisMonthReceived.toLocaleString()} this month.`);
  }

  // --- Top Spending Categories ---
  const topCategories: { name: string; amount: number }[] = [];
  const categoryMap: Record<string, string> = {
    'zomato': 'Food',
    'swiggy': 'Food',
    'uber': 'Travel',
    'ola': 'Travel',
    'amazon': 'Shopping',
    'flipkart': 'Shopping',
    'paytm': 'Recharge',
    'airtel': 'Recharge'
  };

  const categoryAmounts: Record<string, number> = {};
  transactions
    .filter(t => t.status === "SUCCESS" && getType(t) === "DEBIT")
    .forEach(t => {
      const name = t.merchantName?.toLowerCase() || '';
      let category = 'Other';
      for (const [key, val] of Object.entries(categoryMap)) {
        if (name.includes(key)) {
          category = val;
          break;
        }
      }
      categoryAmounts[category] = (categoryAmounts[category] || 0) + t.amount;
    });

  Object.entries(categoryAmounts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([name, amount]) => {
      topCategories.push({ name, amount });
    });

  return {
    balance: currentBalance,
    thisMonth: {
      sent: thisMonthSent,
      received: thisMonthReceived,
      netFlow: thisMonthReceived - thisMonthSent,
      count: thisMonthCount,
      totalSpent: thisMonthSent,
      totalReceived: thisMonthReceived,
    },
    lastMonth: {
      totalSpent: lastMonthSent,
      totalReceived: lastMonthReceived,
    },
    weeklySpending,
    biggestSent: biggestSent
      ? {
          amount: biggestSent.amount,
          merchantName: biggestSent.merchantName,
          date: new Date(biggestSent.timestamp).toLocaleString(),
        }
      : null,
    frequentMerchant,
    averageTransaction,
    successRate: {
      success: successCount,
      failed: failedCount,
      percentage: successPercentage,
    },
    insights,
    topCategories,
  };
}