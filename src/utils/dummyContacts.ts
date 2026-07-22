export interface Contact {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  bankName: string;
}

export const DUMMY_CONTACTS: Contact[] = [
  {
    id: "s1",
    name: "Savi Kundu",
    phone: "+919876543220",
    upiId: "savi.kundu@paytm",
    bankName: "Paytm Payments Bank",
  },
  {
    id: "s2",
    name: "Vivek Sharma",
    phone: "+919876543221",
    upiId: "vivek.sharma@upi",
    bankName: "HDFC Bank",
  },
  {
    id: "s3",
    name: "Kuldeep Kumar",
    phone: "+919876543222",
    upiId: "kuldeep.k@icici",
    bankName: "ICICI Bank",
  },
  {
    id: "s4",
    name: "Mukul Garments",
    phone: "+919876543223",
    upiId: "mukul.store@paytm",
    bankName: "Paytm Payments Bank",
  },
  {
    id: "s5",
    name: "Harsh Chaudhary",
    phone: "+919876543224",
    upiId: "harsh.c@axis",
    bankName: "Axis Bank",
  },
  {
    id: "s6",
    name: "Ayan Mishra",
    phone: "+919876543225",
    upiId: "ayan.mishra@upi",
    bankName: "Bank of Baroda",
  },
  {
    id: "s7",
    name: "Nitesh Dalal",
    phone: "+919876543226",
    upiId: "nitesh.dalal@pnb",
    bankName: "Punjab National Bank",
  },
  {
    id: "s8",
    name: "Harshit Dalal",
    phone: "+919876543227",
    upiId: "harshit.dalal@canara",
    bankName: "Canara Bank",
  },
];
