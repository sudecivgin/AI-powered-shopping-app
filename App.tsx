import React, { useEffect } from 'react';
import { StatusBar, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
} from '@react-navigation/native';

import AppNavigator from './src/navigation/AppNavigation';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import './src/i18n'; // 🔹 i18n init
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import axios from 'axios';

import { ThemeProvider, useAppTheme } from './src/theme/ThemeContext';
import { LanguageProvider } from './src/context/LanguageContext'; // 🔹 EKLENDİ

function Root() {
  const { theme, colors } = useAppTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    // Google Sign-In config
    GoogleSignin.configure({
      webClientId:
        'REPLACE_WITH_YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
      offlineAccess: true,
      ...(Platform.OS === 'ios'
        ? { iosClientId: 'OPTIONAL_IOS_CLIENT_ID.apps.googleusercontent.com' }
        : {}),
    });

    // FCM + Notifee setup
    (async () => {
      if (Platform.OS === 'android') {
        await notifee.createChannel({
          id: 'default',
          name: 'Genel',
          importance: AndroidImportance.HIGH,
        });
      }

      await messaging().requestPermission();

      const fcmToken = await messaging().getToken();
      console.log('FCM TOKEN:', fcmToken);

      try {
        await axios.post(
          'http://10.0.2.2:7046/api/notifications/register',
          { fcmToken },
        );
      } catch (e: any) {
        console.log('Token register failed:', e?.message);
      }

      const unsub = messaging().onMessage(async msg => {
        await notifee.displayNotification({
          title: msg.notification?.title ?? 'Bilgi',
          body: msg.notification?.body ?? 'Mesaj',
          android: { channelId: 'default' },
        });
      });

      return () => unsub();
    })();
  }, []);

  // 🔹 Navigation temasını ThemeContext renkleriyle birleştiriyoruz
  const navigationTheme = isDark
    ? {
        ...NavigationDarkTheme,
        colors: {
          ...NavigationDarkTheme.colors,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          primary: colors.primary,
          border: colors.card,
          notification: colors.primary,
        },
      }
    : {
        ...NavigationLightTheme,
        colors: {
          ...NavigationLightTheme.colors,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          primary: colors.primary,
          border: colors.card,
          notification: colors.primary,
        },
      };

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      <NavigationContainer theme={navigationTheme}>
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <Root />
      </LanguageProvider>
    </ThemeProvider>
  );
}
