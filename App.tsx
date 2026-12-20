import React, { useEffect } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import CatalogScreen from './src/screens/CatalogScreen';
import QuoteScreen from './src/screens/QuoteScreen';
import OrdersScreen from './src/screens/OrdersScreen';
import AuthScreen from './src/screens/AuthScreen';
import VendorsScreen from './src/screens/VendorsScreen';
import CartScreen from './src/screens/CartScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import SyncStatusScreen from './src/screens/SyncStatusScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import OrderDetailScreen from './src/screens/OrderDetailScreen';
import ScanScreen from './src/screens/ScanScreen';
import LandingScreen from './src/screens/LandingScreen';
import ChatScreen from './src/screens/ChatScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PrivacyScreen from './src/screens/PrivacyScreen';
import LegalScreen from './src/screens/LegalScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import ConsentBanner from './src/components/ConsentBanner';
import ErrorBoundary from './src/components/ErrorBoundary';
import InstallPrompt from './src/components/InstallPrompt';
import { usePrivacy } from './src/store/privacy';
import { useFavorites, useRecent } from './src/store/favorites';
import { useNotifyCenter } from './src/store/notifyCenter';
import { restoreSession } from './src/api/auth';
import { useCart } from './src/store/cart';
import { useOutbox } from './src/store/outbox';
import { useAddresses } from './src/store/addresses';
import { useChat } from './src/store/chat';
import { useNetwork } from './src/store/network';
import NetBanner from './src/components/NetBanner';
import { ensureNotifyPermission, notify } from './src/utils/notifications';
import { flushOutbox } from './src/api/sync';
import { log } from './src/utils/logger';
import NetInfo from '@react-native-community/netinfo';

import { SafeAreaProvider } from 'react-native-safe-area-context';

const Stack = createNativeStackNavigator();
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 2,
      retryDelay: (n) => Math.min(1000 * 2 ** n, 8000),
      refetchOnReconnect: true,
    },
  },
});
const navRef = createNavigationContainerRef();

export default function App() {
  useEffect(() => {
    restoreSession().catch(() => {});
    usePrivacy.getState().load().catch(() => {});
    useFavorites.getState().load().catch(() => {});
    useRecent.getState().load().catch(() => {});
    useNotifyCenter.getState().load().catch(() => {});
    useCart.getState().load().catch(() => {});
    useOutbox.getState().load().catch(() => {});
    useAddresses.getState().load().catch(() => {});
    useChat.getState().load().catch(() => {});
    ensureNotifyPermission().catch(() => {});

    // Track online/offline; auto-flush outbox on reconnect.
    const unsub = NetInfo.addEventListener((state) => {
      const was = useNetwork.getState().isConnected;
      useNetwork.getState().set({
        isConnected: state.isConnected,
        isInternetReachable: state.isInternetReachable,
        lastChanged: new Date().toISOString(),
        wasOffline: useNetwork.getState().wasOffline || state.isConnected === false,
      });
      log('net.change', { connected: state.isConnected, type: state.type });
      if (was === false && state.isConnected) {
        flushOutbox()
          .then((r) => {
            if (r.ok > 0) notify('Back online', `Synced ${r.ok} queued order(s).`);
          })
          .catch(() => {});
        // Messenger rule: flush queued chat sends on the same reconnect.
        useChat.getState().flushQueue()
          .then((r) => {
            if (r.synced > 0) notify('Chats synced', `${r.synced} queued message(s) sent.`);
          })
          .catch(() => {});
      }
    });
    NetInfo.fetch().catch(() => {});
    return () => unsub();
  }, []);

  return (
    <ErrorBoundary>
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer ref={navRef}>
          <StatusBar style="dark" />
          <InstallPrompt />
          <NetBanner />
          <Stack.Navigator
            initialRouteName="Landing"
            screenOptions={{
              headerStyle: { backgroundColor: '#FFFFFF' },
              headerTintColor: '#0F172A',
              headerTitleStyle: { fontWeight: '700', fontSize: 17 },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: '#F8FAFC' },
            }}
          >
            <Stack.Screen name="Landing" component={LandingScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Auth" component={AuthScreen} options={{ title: 'Sign in' }} />
            <Stack.Screen name="Catalog" component={CatalogScreen} options={{ title: 'B2B Catalog' }} />
            <Stack.Screen name="Cart" component={CartScreen} options={{ title: 'Cart' }} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
            <Stack.Screen name="Vendors" component={VendorsScreen} options={{ title: 'Vendors' }} />
            <Stack.Screen name="Quote" component={QuoteScreen} options={{ title: 'Request Quote' }} />
            <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'Orders' }} />
            <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Order Detail' }} />
            <Stack.Screen name="Scan" component={ScanScreen} options={{ title: 'Scan SKU' }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Messages' }} />
            <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
            <Stack.Screen name="SyncStatus" component={SyncStatusScreen} options={{ title: 'Sync Status' }} />
            <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
            <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ title: 'Privacy & data' }} />
            <Stack.Screen name="Legal" component={LegalScreen} options={{ title: 'Legal' }} />
          </Stack.Navigator>
          <ConsentBanner onLegal={(doc) => { if (navRef.isReady()) (navRef.navigate as any)('Legal', { doc }); }} />
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
    </ErrorBoundary>
  );
}
