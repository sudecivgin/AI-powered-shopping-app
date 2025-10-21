// App.tsx
import React, { useEffect } from 'react';
import { StatusBar, useColorScheme, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigation';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export default function App() {
  const isDark = useColorScheme() === 'dark';

  useEffect(() => {
    // Firebase Console > OAuth 2.0 Client IDs > Web client ID
    GoogleSignin.configure({
      webClientId: 'REPLACE_WITH_YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
      offlineAccess: true,
      // (Opsiyonel) iOS için ayrı client ID'n varsa ekle
      ...(Platform.OS === 'ios'
        ? { iosClientId: 'OPTIONAL_IOS_CLIENT_ID.apps.googleusercontent.com' }
        : {}),
    });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
