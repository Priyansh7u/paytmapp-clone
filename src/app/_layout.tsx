import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="qr" />
      <Stack.Screen name="payment" />
      <Stack.Screen name="upi-pin" />
      <Stack.Screen name="success" />
      <Stack.Screen name="receipt" />
      <Stack.Screen name="history" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="home" />

      {/* New screens */}
      <Stack.Screen name="help-support" />
      <Stack.Screen name="upi-settings" />
      <Stack.Screen name="profile-settings" />
      <Stack.Screen name="refer-win" />
      <Stack.Screen name="appearance" />
      <Stack.Screen name="automatic-payments" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="search" />
      <Stack.Screen name="orders-bookings" />

      <Stack.Screen name="upi-lite-activate" />
      <Stack.Screen name="add-money" />
      <Stack.Screen name="manage-banks" />
      <Stack.Screen name="add-bank" />
    </Stack>
  );
}
