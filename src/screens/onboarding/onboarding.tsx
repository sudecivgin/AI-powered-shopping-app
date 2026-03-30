import React, { useMemo, useCallback, useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StyleSheet as RNStyleSheet,
  Pressable,
  ImageBackground,
  ImageSourcePropType,
  Image,
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { useNavigation } from '@react-navigation/native';
import LottieView from 'lottie-react-native';

import Fonts from '../../constants/Fonts';
import { useAppTheme } from '../../theme/ThemeContext';
import { useTranslation } from 'react-i18next';
const { width: SW } = Dimensions.get('window');
const R = { padX: 0.064, btn: 0.195, kicker: 0.038, rowFromBtn: 0.26 } as const;
const P = Math.round(SW * R.padX);

const BTN = 106.74;
const EDGE = 90;
const GAP = 6.869;
const DESIGN_HEIGHT = 844;

type StepImage = ImageSourcePropType | string;

export type OnboardingStep = {
  title: string;
  desc: string;
  image: ImageSourcePropType | string;
  overlay?: ImageSourcePropType | string;
  lottie?: { uri: string; autoPlay?: boolean; loop?: boolean; speed?: number };
};

type SliderProps = {
  steps: OnboardingStep[];
  currentStep: number;
  onNext: () => void;
  onComplete: () => void;
};

const rv = (n: number) => RFValue(n, DESIGN_HEIGHT);
const resolveSource = (s: StepImage) => (typeof s === 'string' ? { uri: s } : s);

const isColorString = (val: unknown): val is string =>
  typeof val === 'string' &&
  (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(val) || /^rgba?\(/i.test(val));

export const OnboardingSlider: React.FC<SliderProps> = ({
  steps,
  currentStep,
  onNext,
  onComplete,
}) => {
  const { theme, colors } = useAppTheme();
  const isLast = useMemo(() => currentStep >= steps.length - 1, [currentStep, steps.length]);
  const step = steps[currentStep];

  const lottieRef = useRef<LottieView>(null);

  useEffect(() => {
    if (lottieRef.current) {
      try {
        lottieRef.current.reset?.();
        lottieRef.current.play?.();
      } catch {}
    }
  }, [currentStep]);

  const handlePress = useCallback(() => {
    if (isLast) onComplete();
    else onNext();
  }, [isLast, onComplete, onNext]);

  const imageIsColor = isColorString(step.image);
  const showImageBackground = !imageIsColor && theme === 'dark';

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.bgWrap,
          {
            backgroundColor:
              theme === 'dark'
                ? imageIsColor
                  ? (step.image as string)
                  : colors.background
                : colors.background,
          },
        ]}
        pointerEvents="none"
        focusable={false}
        importantForAccessibility="no-hide-descendants"
      >
        {showImageBackground && (
          <ImageBackground
            source={resolveSource(step.image)}
            resizeMode="cover"
            blurRadius={18}
            style={RNStyleSheet.absoluteFill}
          />
        )}

        {step.lottie?.uri && (
          <LottieView
            key={`${currentStep}-${step.lottie.uri}`}
            ref={lottieRef}
            source={{ uri: step.lottie.uri }}
            autoPlay={step.lottie.autoPlay ?? true}
            loop={step.lottie.loop ?? true}
            speed={step.lottie.speed ?? 1}
            style={styles.lottie}
          />
        )}

        {step.overlay && (
          <Image
            source={resolveSource(step.overlay)}
            style={styles.overlayImg}
            resizeMode="contain"
          />
        )}
      </View>

      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: colors.text }]}>{step.title}</Text>
        <Text style={[styles.desc, { color: colors.text }]}>{step.desc}</Text>
      </View>

      <View style={styles.pager}>
        {steps.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: i === currentStep ? colors.primary : colors.text },
            ]}
          />
        ))}
      </View>

      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.arrowBtn,
          { backgroundColor: colors.primary },
          pressed && { opacity: 0.9 },
        ]}
      >
        <Text style={[styles.arrowText, { color: colors.background }]}>➜</Text>
      </Pressable>
    </View>
  );
};

const Onboarding: React.FC = () => {
  const navigation = useNavigation<any>();
  const [currentStep, setCurrentStep] = useState(0);
  const { colors } = useAppTheme();
  const { t } = useTranslation(); // 🔹

  const steps = useMemo<OnboardingStep[]>(
    () => [
      {
        title: t('onboarding.slide1Title'),
        desc: t('onboarding.slide1Desc'),
        image: '#0f1820',
        lottie: {
          uri: 'https://lottie.host/31fb0e0d-bfd0-4237-9010-b44c840d1c0f/sJWlJlFqr4.lottie',
          autoPlay: true,
          loop: true,
          speed: 3,
        },
      },
      {
        title: t('onboarding.slide2Title'),
        desc: t('onboarding.slide2Desc'),
        image: '#0f1820',
        lottie: {
          uri: 'https://lottie.host/e604bd11-c8cd-48ae-bfcf-88f2887cbbc8/syQ0Fx8SEb.lottie',
          autoPlay: true,
          loop: true,
          speed: 1.5,
        },
      },
    ],
    [t],
  );

  const handleNext = useCallback(
    () => setCurrentStep(p => Math.min(p + 1, steps.length - 1)),
    [steps.length],
  );

  const handleComplete = useCallback(() => {
    navigation.replace('Login');
  }, [navigation]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.primary }]}>
      <OnboardingSlider
        steps={steps}
        currentStep={currentStep}
        onNext={handleNext}
        onComplete={handleComplete}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  root: { flex: 1, backgroundColor: '#000000' },

  bgWrap: {
    ...RNStyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },

  overlayImg: {
    ...RNStyleSheet.absoluteFillObject,
  },

  textWrap: {
    position: 'absolute',
    left: P,
    right: P,
    bottom: BTN + 84,
  },

  title: {
    color: '#ffffff',
    fontFamily: Fonts.semiBold,
    fontSize: rv(25),
    lineHeight: Math.round(rv(30) * 1.2),
    textAlign: 'center',
  },

  desc: {
    marginTop: 10,
    color: '#d1d5db',
    fontFamily: Fonts.bold,
    fontSize: rv(17),
    lineHeight: Math.round(rv(18) * 1.45),
    opacity: 0.95,
    textAlign: 'center',
    marginBottom: 15,
  },

  pager: {
    position: 'absolute',
    left: P,
    bottom: BTN,
    flexDirection: 'row',
    alignItems: 'center',
    gap: GAP,
  },

  dot: {
    width: 12,
    height: 12,
    borderRadius: 7,
    backgroundColor: '#6b7280',
  },

  arrowBtn: {
    position: 'absolute',
    right: P,
    bottom: RFValue(EDGE, DESIGN_HEIGHT),
    width: 70,
    height: 60,
    borderRadius: 28,
    backgroundColor: '#14a5a3ff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
    elevation: 4,
  },

  arrowText: {
    color: '#ffffff',
    fontSize: 24,
    marginTop: -2,
    fontFamily: Fonts.grotesk,
  },

  lottie: {
    ...RNStyleSheet.absoluteFillObject,
    top: 140,
    left: 25,
    width: SW * 0.9,
    height: SW * 0.9,
    alignSelf: 'center',
  },
});

export default Onboarding;