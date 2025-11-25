import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
  Platform,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RFValue } from 'react-native-responsive-fontsize';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Colors from '../constants/Colors';
import Fonts from '../constants/Fonts';
import LottieView from 'lottie-react-native';
import { useAppTheme } from '../theme/ThemeContext';
import { useTranslation } from 'react-i18next'; // 🔹

type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Welcome: { name?: string; next?: keyof RootStackParamList } | undefined;
  MainTabs: undefined;
};

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(() => resolve(), ms));

export default function WelcomeScreen({ route, navigation }: Props) {
  const insets = useSafeAreaInsets();
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(16)).current;

  const { theme, colors } = useAppTheme();
  const { t } = useTranslation(); // 🔹

  const name = route?.params?.name || 'User';
  const next = route?.params?.next || 'MainTabs';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start();

    let alive = true;
    (async () => {
      await wait(1200);
      if (!alive) return;
      navigation.replace(next as keyof RootStackParamList);
    })();

    return () => {
      alive = false;
    };
  }, [navigation, next, fade, slide]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop:
            insets.top +
            (Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0),
        },
      ]}
    >
      <StatusBar
        barStyle={theme === 'dark' ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fade,
            transform: [{ translateY: slide }],
          },
        ]}
      >
        <LottieView
          source={require('../assets/lottie/Welcome Animation (1).json')}
          autoPlay
          loop
          style={styles.lottie}
        />
        <Text style={[styles.title, { color: colors.text }]}>
          {t('welcome.title', { name })}
        </Text>
        <Text
          style={[
            styles.desc,
            { color: theme === 'dark' ? Colors.grayLight : colors.text + '99' },
          ]}
        >
          {t('welcome.subtitle')}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.darkblue,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: RFValue(24, 844),
  },
  content: {
    alignItems: 'center',
    marginTop: RFValue(150, 844),
  },
  lottie: {
    width: RFValue(230, 844),
    height: RFValue(230, 844),
    marginBottom: RFValue(20, 844),
  },
  title: {
    color: Colors.white,
    fontFamily: Fonts.bold,
    fontSize: RFValue(28, 844),
    lineHeight: RFValue(34, 844),
    marginBottom: RFValue(8, 844),
  },
  desc: {
    color: Colors.grayLight,
    fontFamily: Fonts.regular,
    fontSize: RFValue(14, 844),
    textAlign: 'center',
  },
});
