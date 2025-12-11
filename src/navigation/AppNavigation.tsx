// src/navigation/AppNavigation.tsx
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import Onboarding from '../screens/onboarding/onboarding';
import LoginScreen from '../screens/LoginScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import MainTabs from '../navigation/MainTabs';          // <- tabların olduğu component
import AccountSettingsScreen from '../screens/AccountSettingsScreen';

// 🔹 Root stack tipi
export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Welcome: { name?: string; next?: keyof RootStackParamList } | undefined;
  MainTabs: undefined;
  AccountSettings: undefined;
  ChangePassword: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const [loading, setLoading] = useState(true);
  const [seenOnboarding, setSeenOnboarding] = useState<boolean>(false);
  

  useEffect(() => {
    (async () => {
      try {
        const v = await AsyncStorage.getItem('onboardingDone');
        setSeenOnboarding(v === '1');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}
      initialRouteName={seenOnboarding ? 'Login' : 'Onboarding'}
    >
      <Stack.Screen name="Onboarding" component={Onboarding} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} />
     <Stack.Screen
          name="ChangePassword"
          component={ChangePasswordScreen}
        />
    
    </Stack.Navigator>
  );
}
