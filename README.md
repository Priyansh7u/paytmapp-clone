# Paytm App Clone
This repository contains a functional clone of the Paytm mobile application, built using React Native and Expo. The project replicates key UI/UX flows and features of the popular Indian payment app, providing a comprehensive example of a modern mobile application architecture. It uses local storage (`AsyncStorage`) to simulate backend functionality for user data, transactions, and bank accounts.

## Features

-   **Complete Payment Flow:** From QR/UPI ID entry to a realistic UPI PIN screen and an animated success page.
-   **UPI Money Transfer:**
    -   Scan & Pay QR codes.
    -   Pay to Mobile/Contact and Bank Account.
    -   Dynamic payment and receipt generation.
-   **Comprehensive History:**
    -   Detailed transaction history grouped by month.
    -   Search by merchant, UPI ID, or transaction ID.
    -   Filter transactions by status (Successful, Failed) and date.
    -   Download transaction history as a CSV file.
-   **Account Management:**
    -   Add, link, and manage multiple bank accounts.
    -   Set a primary bank account for receiving payments.
-   **Profile & Settings:**
    -   View and edit user profile details, including name, mobile number, and profile picture.
    -   Manage UPI IDs and security settings.
-   **Notification Center:** A dedicated screen for app notifications with read/unread status and swipe-to-delete functionality.
-   **Simulated Backend:** Utilizes `AsyncStorage` to persist user data, balance, transaction history, and notifications, making the app stateful across sessions.
-   **Service Integration:** Includes a WebView for integrating external web-based services like recharges and bill payments.

## Tech Stack

-   **Framework:** React Native with Expo
-   **Routing:** Expo Router (File-based)
-   **Language:** TypeScript
-   **UI & Animation:** React Native Reanimated, Expo Image, Expo Linear Gradient
-   **Local Storage:** `@react-native-async-storage/async-storage`
-   **Device APIs:** Expo Camera (for QR scanning), Expo Haptics, Expo Sharing

## Getting Started

### Prerequisites

-   Node.js (LTS version)
-   npm or yarn
-   Expo Go app on your iOS/Android device, or a configured emulator/simulator.

### Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/priyansh7u/paytmapp-clone.git
    cd paytmapp-clone
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the application:**
    ```bash
    npx expo start
    ```
    This will start the Metro bundler. You can then run the app on your preferred device:
    -   Scan the QR code with the Expo Go app.
    -   Press `a` to run on an Android emulator.
    -   Press `i` to run on an iOS simulator.

## Project Structure

The project's source code is organized within the `src` directory, following a feature-oriented structure.

```
src
├── app/            # Expo Router screens (file-based routing)
├── assets/         # Images, fonts, and other static files
├── components/     # Reusable UI components (e.g., NumericKeyboard, SearchBar)
├── constants/      # Theme, colors, and other global constants
├── hooks/          # Custom React hooks (e.g., useColorScheme, useBalance)
├── services/       # Business logic simulation (paymentEngine, bankEngine)
├── storage/        # AsyncStorage wrappers for data persistence (user, transaction, etc.)
└── utils/          # Helper functions (formatting, analytics)
```

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
