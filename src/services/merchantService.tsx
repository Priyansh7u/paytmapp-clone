// app/services/merchantService.ts

export interface MerchantInfo {
  logo: string; // ✅ Now a string URL instead of require()
  brandColor: string;
  verified: boolean;
  type:
    | "wallet"
    | "bank"
    | "retail"
    | "ecommerce"
    | "utility"
    | "hospital"
    | "fuel"
    | "government"
    | "education"
    | "insurance";
  displayName: string;
}

// ✅ All logos are now high-quality Online URLs
export const MERCHANT_REGISTRY: Record<string, MerchantInfo> = {
  // UPI Apps
  "@paytm": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRqY5rqOZ0G0FUGDTuiHKbQur54ifj-KDyC2-y2sLnswQ&s=10",
    brandColor: "#00BAF2",
    verified: false,
    type: "wallet",
    displayName: "Paytm",
  },
  "@ptys": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRqY5rqOZ0G0FUGDTuiHKbQur54ifj-KDyC2-y2sLnswQ&s=10",
    brandColor: "#00BAF2",
    verified: false,
    type: "wallet",
    displayName: "Paytm",
  },
  "@phonepe": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUaGx80w4ExQsN4PyJBMIbAhHcW2sv9b2a-LElFGu_Aw&s=10",
    brandColor: "#5F259F",
    verified: false,
    type: "wallet",
    displayName: "PhonePe",
  },
  "@gpay": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQgESxf1uRDYIV913QUHg2V5ZQQEKsIdOr1X-ehSSrR2g&s=10.png",
    brandColor: "#4285F4",
    verified: false,
    type: "wallet",
    displayName: "Google Pay",
  },
  "@icici": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7Ws2PS0581jGUsqtD2gttsN91HV-HL0tdRSjt7qtFuw&s=10",
    brandColor: "#4285F4",
    verified: false,
    type: "wallet",
    displayName: "Google Pay (ICICI)",
  },
  "@pnb": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ7_tvUV3eSCkGqSYgGM4oAbvF1T7fE5L7SxHbHtI6Dfg&s=10",
    brandColor: "#4285F4",
    verified: false,
    type: "wallet",
    displayName: "Google Pay (PNB)",
  },
  "@sbi": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQT3Tk0eKEclhCBCgyhA932EPZs9C3vPVsP0KtixZtbIA&s=10",
    brandColor: "#4285F4",
    verified: false,
    type: "wallet",
    displayName: "Google Pay (SBI)",
  },
  "@okhdfcbank": {
    logo: "https://companieslogo.com/img/orig/HDB-bb6241fe.png?t=1720244492",
    brandColor: "#4285F4",
    verified: false,
    type: "wallet",
    displayName: "Google Pay (HDFC)",
  },
  "@airtel": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRT_E4ha7_2dI9xhzMj4ZjEKbG81K3rSw2to2W3jez-Wg&s=10",
    brandColor: "#E71D36",
    verified: false,
    type: "wallet",
    displayName: "Airtel Payments Bank",
  },

  // E-Commerce
  amazon: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTi6U-KSnY_r4hsTsVxDuaaM1suHkBJRHcyaf65xF5PJQ&s=10.png",
    brandColor: "#FF9900",
    verified: false,
    type: "ecommerce",
    displayName: "Amazon",
  },
  flipkart: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJm8hC2tO7veDcOR-uEEKXnpBNamiosUqoR4tYrr9NFA&s=10",
    brandColor: "#2874F0",
    verified: false,
    type: "ecommerce",
    displayName: "Flipkart",
  },
  swiggy: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQVh1JWNuJ6a-hEbqmUngLgwWAkHgVvUx_ebgj5X5veA&s",
    brandColor: "#FC8019",
    verified: false,
    type: "ecommerce",
    displayName: "Swiggy",
  },
  zomato: {
    logo: "https://upload.wikimedia.org/wikipedia/commons/7/75/Zomato_logo.png",
    brandColor: "#E23744",
    verified: false,
    type: "ecommerce",
    displayName: "Zomato",
  },

  // Utilities
  irctc: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToGJyt4dv37wY_ICM946UU9Nd_z0KjmXbUoEp3-aL-Bw&s=10",
    brandColor: "#0066B3",
    verified: false,
    type: "utility",
    displayName: "IRCTC",
  },
  jio: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRO41UHRAyJ7lGlRQy4yg8CtefSKjUjtUoagI3yZPI2mw&s=10",
    brandColor: "#00BFFF",
    verified: false,
    type: "utility",
    displayName: "Jio",
  },
  lic: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQFzspK_wAWAM6aVOwFJXAcDBLyF4LIP14nMy_UHGKHaQ&s=10",
    brandColor: "#003366",
    verified: false,
    type: "insurance",
    displayName: "LIC",
  },

  // New Categories
  apollo: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ97SoUj1gsXbvoBfzT0iVui4Ys1YpKLmuYIfxGg5Q9aw&s=10",
    brandColor: "#0069AA",
    verified: false,
    type: "hospital",
    displayName: "Apollo Hospitals",
  },
  "indian oil": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTqHqmWDkx-wsnxAPQsWp7vTywFCktuwuW2U_0sqYTBVA&s=10",
    brandColor: "#FF6600",
    verified: false,
    type: "fuel",
    displayName: "Indian Oil",
  },
  "bharat gas": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJlYJskJ-Ydd2hA0sczD-APx5WozKi8CfRTxtVue9W1w&s=10",
    brandColor: "#E11931",
    verified: false,
    type: "fuel",
    displayName: "Bharat Gas",
  },
  education: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTDjOXUXILnSreFijpQtDAqVoHVHZZ3L1HETSSM7zd0sA&s=10",
    brandColor: "#2E7D32",
    verified: false,
    type: "education",
    displayName: "Educational Institution",
  },
  government: {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTI8DEE0hHsbO2SMx1ste6daJw2_XrAiwEezDnnelHCbA&s=10",
    brandColor: "#1A237E",
    verified: false,
    type: "government",
    displayName: "Government Service",
  },
};

// ✅ Bank Info (Online URLs)
export const BANKS: Record<string, MerchantInfo> = {
  "@ybl": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSFgQLAstotTpIeM3VYRYJVD9cxNhdP4uhgYt53zfMeGw&s=10",
    brandColor: "#0056D2",
    verified: false,
    type: "bank",
    displayName: "Yes Bank",
  },
  "@ibl": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSy6plc70dSpqk8MEvS3fU-ZOfiMluxGx9F5heNBiYUvw&s=10",
    brandColor: "#002970",
    verified: false,
    type: "bank",
    displayName: "Indian Bank",
  },
  "@okbizaxis": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRBGNf4IvYHOIHiC49ZQAr3ePyMtPXuynRwIGzeVONpdA&s=10",
    brandColor: "#7A2B8C",
    verified: false,
    type: "bank",
    displayName: "Axis Bank",
  },
  "@unionbankofindia": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTTQASHyp9fPnRYB1mhY2fOn3Rsks9vJj2ch5T3H-zu8w&s=10",
    brandColor: "#7A2B8C",
    verified: false,
    type: "bank",
    displayName: "Union Bank of India",
  },
  "@nyes": {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTFAfodFObIZj_ARtRCZ-mjTAeVwgLQuzU4gBWnSKdcjw&s=10",
    brandColor: "#7A2B8C",
    verified: false,
    type: "bank",
    displayName: "Navi",
  },
};

export const getMerchantInfo = (
  upiId: string,
  merchantName: string,
): MerchantInfo => {
  // Sanitize merchant name before matching
  const safeName = (merchantName ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "");
  const safeUpi = upiId.toLowerCase();

  // 1. Check exact merchant name match
  for (const [key, info] of Object.entries(MERCHANT_REGISTRY)) {
    if (safeName.includes(key)) {
      return info;
    }
  }

  // 2. Check UPI ID handle
  for (const [key, info] of Object.entries(MERCHANT_REGISTRY)) {
    if (safeUpi.includes(key)) {
      return info;
    }
  }

  // 3. Check bank handles
  for (const [key, info] of Object.entries(BANKS)) {
    if (safeUpi.includes(key)) {
      return info;
    }
  }

  // Fallback for Unknown Merchants
  return {
    logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRi19L-svsMalXc-xFBIN_RznjBdiC8vCBQzJAebttqNQ&s",
    brandColor: "#4E5D6C",
    verified: false,
    type: "retail",
    displayName: merchantName || "Unknown Merchant",
  };
};
