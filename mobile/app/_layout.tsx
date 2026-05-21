import { useEffect, useState } from 'react';
import { Stack, router, Slot } from 'expo-router';
import { isAuthenticated } from '../src/api/auth';
import { View, ActivityIndicator } from 'react-native';
import { ToastProvider } from '../src/components/Toast';

export default function RootLayout() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isAuth, setIsAuth] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const authStatus = await isAuthenticated();
      setIsAuth(authStatus);
    } catch (error) {
      setIsAuth(false);
    } finally {
      setIsLoaded(true);
    }
  }

  useEffect(() => {
    if (isLoaded) {
      if (isAuth) {
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    }
  }, [isLoaded, isAuth]);

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2E7D32" />
      </View>
    );
  }

  return (
    <ToastProvider>
      <Slot />
    </ToastProvider>
  );
}

