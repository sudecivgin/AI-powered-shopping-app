import React, { useEffect } from 'react';
import { StatusBar, useColorScheme, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigation';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import axios from 'axios';

export default function App() {
  const isDark = useColorScheme() === 'dark';

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: 'REPLACE_WITH_YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
      offlineAccess: true,
      ...(Platform.OS === 'ios'
        ? { iosClientId: 'OPTIONAL_IOS_CLIENT_ID.apps.googleusercontent.com' }
        : {}),
    });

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
        await axios.post('http://10.0.2.2:7046/api/notifications/register', { fcmToken });
      } catch (e) {
        console.log('Token register failed:', (e as any)?.message);
      }

      const unsub = messaging().onMessage(async (msg) => {
        await notifee.displayNotification({
          title: msg.notification?.title ?? 'Bilgi',
          body: msg.notification?.body ?? 'Mesaj',
          android: { channelId: 'default' },
        });
      });

      return () => unsub();
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={'light-content'}
        backgroundColor="transparent"
        translucent={true}
      />
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
