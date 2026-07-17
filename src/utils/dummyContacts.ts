export interface Contact {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  bankName: string;
}

export const DUMMY_CONTACTS: Contact[] = [
  { id: "1", name: "Rahul Sharma", phone: "+919876543210", upiId: "rahul@paytm", bankName: "State Bank of India" },
  { id: "2", name: "Priya Singh", phone: "+919876543211", upiId: "priya.singh@upi", bankName: "HDFC Bank" },
  { id: "3", name: "Amit Kumar", phone: "+919876543212", upiId: "amit.k@icici", bankName: "ICICI Bank" },
  { id: "4", name: "Sneha Patel", phone: "+919876543213", upiId: "sneha@axis", bankName: "Axis Bank" },
  { id: "5", name: "Vikram Rathore", phone: "+919876543214", upiId: "vikram.r@upi", bankName: "Bank of Baroda" },
  { id: "6", name: "Anjali Mehta", phone: "+919876543215", upiId: "anjali.m@upi", bankName: "Punjab National Bank" },
  { id: "7", name: "Karan Johar", phone: "+919876543216", upiId: "karan.j@upi", bankName: "Canara Bank" },
];