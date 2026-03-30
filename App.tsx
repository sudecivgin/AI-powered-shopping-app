import React, { useEffect, useState } from "react";
import { StatusBar, Platform, View, StyleSheet } from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  NavigationContainer,
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
} from "@react-navigation/native";
import FlashMessage from "react-native-flash-message";

import AppNavigator from "./src/navigation/AppNavigation";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import "./src/i18n";
import messaging from "@react-native-firebase/messaging";
import notifee, { AndroidImportance } from "@notifee/react-native";
import axios from "axios";

import { ThemeProvider, useAppTheme } from "./src/theme/ThemeContext";
import { LanguageProvider } from "./src/context/LanguageContext";

/* EKLENEN IMPORTLAR */
import NetInfo from "@react-native-community/netinfo";
import NoConnectionModal from "./src/components/modal/NoConnectionModal";

function Root() {
  const { theme, colors } = useAppTheme();
  const isDark = theme === "dark";
  const insets = useSafeAreaInsets();

  /* EKLENEN STATE */
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: "REPLACE_WITH_YOUR_WEB_CLIENT_ID.apps.googleusercontent.com",
      offlineAccess: true,
      ...(Platform.OS === "ios"
        ? { iosClientId: "OPTIONAL_IOS_CLIENT_ID.apps.googleusercontent.com" }
        : {}),
    });

    (async () => {
      try {
        if (Platform.OS === "android") {
          await notifee.createChannel({
            id: "default",
            name: "Genel",
            importance: AndroidImportance.HIGH,
          });
        }

        await messaging().requestPermission();

        const fcmToken = await messaging().getToken();
        console.log("FCM TOKEN:", fcmToken);

        try {
          await axios.post("http://10.0.2.2:7046/api/notifications/register", {
            fcmToken,
          });
        } catch (e: any) {
          console.log("Token register failed:", e?.message);
        }

        const unsub = messaging().onMessage(async (msg) => {
          await notifee.displayNotification({
            title: msg.notification?.title ?? "Bilgi",
            body: msg.notification?.body ?? "Mesaj",
            android: { channelId: "default" },
          });
        });

        return () => unsub();
      } catch (e: any) {
        console.log("FCM init failed:", e?.message);
      }
    })();
  }, []);

  /* EKLENEN INTERNET LISTENER */
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected =
        state.isConnected && state.isInternetReachable !== false;

      setIsConnected(!!connected);
    });

    return () => unsubscribe();
  }, []);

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
    <>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor="transparent"
        translucent
      />

      <NavigationContainer theme={navigationTheme}>
        <AppNavigator />
      </NavigationContainer>

      <View pointerEvents="box-none" style={styles.flashHost}>
        <FlashMessage
          position="top"
          floating
          statusBarHeight={insets.top + 6}
          style={styles.flash}
          titleStyle={{ marginTop: 0 }}
        />
      </View>

      {/* EKLENEN MODAL */}
      <NoConnectionModal visible={!isConnected} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <Root />
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flashHost: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999999,
    elevation: 999999,
  },
  flash: {
    zIndex: 999999,
    elevation: 999999,
  },
});