import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Image,
  TextInput
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigation';
import { useAppTheme } from '../theme/ThemeContext';
import Fonts from '../constants/Fonts';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext';
import {
  getLlmMode,
  setLlmMode as setLlmModeService,
  type LlmMode,
} from '../services/llm';
import { api } from '../lib/api';
import auth from '@react-native-firebase/auth';

const cloudLlmIcon = require('../assets/cloudllm.png');
const localLlmIcon = require('../assets/localLlm.png');

type RootNav = NativeStackNavigationProp<RootStackParamList>;

export default function SettingsScreen() {
const { theme, colors, setTheme } = useAppTheme();
  const navigation = useNavigation<RootNav>();
const isDark =
  theme === 'dark' ||
  (theme === 'system' && colors.background === '#0a0f15');  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const cardBackground = colors.card;
  const borderColor = isDark ? '#1F2937' : '#E5E7EB';
  const mutedTextColor = isDark ? '#9CA3AF' : '#6B7280';
  const dangerColor = colors.danger;
  const primaryColor = colors.primary;

  const [llmMode, setLlmModeState] = useState<LlmMode>('cloud');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [priceAlertEnabled, setPriceAlertEnabled] = useState(false);
  const [intervalHours, setIntervalHours] = useState(24);
  const [intervalType, setIntervalType] = useState<'hour' | 'day'>('hour');
  const [intervalMenuOpen, setIntervalMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);

const intervalOptions = [
  { label: t('settings.custom'), value: -1 },
  { label: t('settings.every6h'), value: 6 },
  { label: t('settings.every12h'), value: 12 },
  { label: t('settings.every24h'), value: 24, isDefault: true },
  { label: t('settings.every48h'), value: 48 },
];
const getIntervalInHours = (value: number) => {
  return intervalType === 'day' ? value * 24 : value;
};

  useEffect(() => {
    const current = getLlmMode();
    setLlmModeState(current);
  }, []);

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(firebaseUser => {
      if (firebaseUser) {
        const displayName = firebaseUser.displayName || '';
        const email = firebaseUser.email || '';
        const photoURL = firebaseUser.photoURL || null;
        setUserName(displayName || (email ? email.split('@')[0] : ''));
        setUserEmail(email);
        setUserPhoto(photoURL);
      } else {
        setUserName('');
        setUserEmail('');
        setUserPhoto(null);
      }
    });
    return unsubscribe;
  }, []);

useEffect(() => {
  const unsubscribe = auth().onAuthStateChanged(user => {
    if (user) {
      fetchUserSettings(user.uid);
    }
  });

  return unsubscribe;
}, []);

const fetchUserSettings = async (uid: string) => {
  try {
    const res = await api.get(`/api/users/${uid}`);

    const user = res.data;

    console.log('USER DATA:', user);

    setPriceAlertEnabled(user.priceAlertEnabled ?? false);

    const hours = user.priceCheckIntervalHours ?? 24;

    if (hours % 24 === 0) {
      setIntervalType('day');
      setIntervalHours(hours / 24);
    } else {
      setIntervalType('hour');
      setIntervalHours(hours);
    }

  } catch (e) {
    console.log('user fetch error', e);
  }
};

  const handleLlmSelect = async (mode: LlmMode) => {
    setLlmModeState(mode);
    await setLlmModeService(mode);
  };

  const handleManageAccountPress = () => {
    navigation.navigate('AccountSettings');
  };

const handleIntervalSelect = async (value: number) => {

  if (value === -1) {
    setCustomMode(true);
    return;
  }

  if (!value || isNaN(value) || value <= 0) return;

  setCustomMode(false);
  setIntervalHours(value);
  setIntervalMenuOpen(false);

  const hours =
    intervalType === 'day'
      ? value * 24
      : value;

  console.log('GİDEN DATA:', {
    enabled: priceAlertEnabled,
    intervalHours: hours,
  });
  

  if (!priceAlertEnabled) {
    console.log('Alert kapalı → API çağrılmadı');
    return;
  }
  try {
    await api.put('/api/users/price-alert', {
      enabled: priceAlertEnabled,  
      intervalHours: hours,
    });
  } catch (e) {
    console.log('price-alert interval error', e);
  }
};
  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor: colors.background,
          paddingTop: Platform.OS === 'ios' ? insets.top : 0,
          paddingBottom: 0,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('settings.title')}
        </Text>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Profil + Manage Account */}
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>
          <View style={styles.profileRow}>
            {userPhoto ? (
              <Image source={{ uri: userPhoto }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: mutedTextColor }]}>
                <Text style={styles.avatarText}>
                  {(userName || userEmail || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.profileTextContainer}>
              <Text style={[styles.profileName, { color: colors.text }]}>
                {userName || t('settings.userNameFallback', 'User')}
              </Text>
              <Text style={[styles.profileEmail, { color: mutedTextColor }]}>
                {userEmail || t('settings.userEmailFallback', 'no-email')}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.row} onPress={handleManageAccountPress} activeOpacity={0.8}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.manageAccount')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.appearance')}
        </Text>
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>
          <TouchableOpacity
  style={styles.row}
  onPress={() => setThemeMenuOpen(prev => !prev)}
>
<Text style={[styles.rowText, { color: colors.text }]}>
  {t('settings.theme')}
</Text>

  <View style={[styles.intervalSelector, {
    borderColor: themeMenuOpen ? primaryColor : borderColor,
  }]}>
   <Text style={{ color: colors.text }}>
  {theme === 'light'
    ? t('settings.light')
    : theme === 'dark'
    ? t('settings.dark')
    : t('settings.system')}
</Text>

    <Text style={{ color: themeMenuOpen ? primaryColor : mutedTextColor }}>
      {themeMenuOpen ? '▲' : '▼'}
    </Text>
  </View>
</TouchableOpacity>

{themeMenuOpen && (
  <View style={[
    styles.intervalDropdown,
    { backgroundColor: cardBackground, borderColor, marginTop: 6 }
  ]}>

    <TouchableOpacity
      style={styles.intervalOption}
      onPress={() => {
        setTheme('light');
        setThemeMenuOpen(false);
      }}
    >
      <Text style={{ color: colors.text }}>
        {t('settings.light')}
      </Text>
      {theme === 'light' && <Text style={{ color: primaryColor }}>✓</Text>}
    </TouchableOpacity>

    <TouchableOpacity
      style={styles.intervalOption}
      onPress={() => {
        setTheme('dark');
        setThemeMenuOpen(false);
      }}
    >
      <Text style={{ color: colors.text }}>
        {t('settings.dark')}
      </Text>
      {theme === 'dark' && <Text style={{ color: primaryColor }}>✓</Text>}
    </TouchableOpacity>

    <TouchableOpacity
      style={styles.intervalOption}
      onPress={() => {
        setTheme('system');
        setThemeMenuOpen(false);
      }}
    >
      <Text style={{ color: colors.text }}>
        {t('settings.system')} ({t('settings.default')})
      </Text>
      {theme === 'system' && <Text style={{ color: primaryColor }}>✓</Text>}
    </TouchableOpacity>

  </View>
)}
        </View>

        {/* App Preferences */}
        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.appPreferences')}
        </Text>
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.notifications')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.row}
            onPress={() => setLangMenuOpen(prev => !prev)}
            activeOpacity={0.8}
          >
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.language')}
            </Text>
            <View style={styles.langSelected}>
              <Text style={styles.flag}>{language === 'en' ? '🇬🇧' : '🇹🇷'}</Text>
              <Text style={[styles.langCode, { color: mutedTextColor }]}>
                {language === 'en' ? 'EN' : 'TR'}
              </Text>
            </View>
          </TouchableOpacity>

          {langMenuOpen && (
            <View style={[styles.langDropdown, { backgroundColor: cardBackground, borderColor }]}>
              <TouchableOpacity
                style={styles.langOption}
                onPress={() => { setLanguage('tr'); setLangMenuOpen(false); }}
              >
                <Text style={styles.flag}>🇹🇷</Text>
                <Text style={[styles.langLabel, { color: colors.text }]}>Türkçe</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.langOption}
                onPress={() => { setLanguage('en'); setLangMenuOpen(false); }}
              >
                <Text style={styles.flag}>🇬🇧</Text>
                <Text style={[styles.langLabel, { color: colors.text }]}>English</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.dataUsage')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>

<TouchableOpacity
  style={styles.row}
  onPress={() => {
    setIntervalMenuOpen(prev => !prev);
    setCustomMode(false); 
  }}
>
  <Text style={[styles.rowText, { color: colors.text }]}>
    {t('settings.updateFrequency', 'Güncelleme Sıklığı')}
  </Text>

  <View style={[styles.intervalSelector, {
    borderColor: intervalMenuOpen ? primaryColor : borderColor,
  }]}>
    <Text style={[styles.intervalSelectorText, { color: colors.text }]}>
      {customMode
        ? t('settings.custom')
        : intervalOptions.find(o => o.value === intervalHours)?.label ??
          (intervalType === 'day'
            ? `${intervalHours} ${t('settings.day')}`
            : `${intervalHours} ${t('settings.hour')}`)}
    </Text>

    <Text style={{ color: intervalMenuOpen ? primaryColor : mutedTextColor }}>
      {intervalMenuOpen ? '▲' : '▼'}
    </Text>
  </View>
</TouchableOpacity>
{intervalMenuOpen && (
  <View style={[styles.intervalDropdown, { backgroundColor: cardBackground, borderColor }]}>

   
    {!customMode && (
      <>
        {intervalOptions.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={styles.intervalOption}
            onPress={() => handleIntervalSelect(option.value)}
          >
            <Text style={{ color: colors.text }}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </>
    )}


    {customMode && (
      <>
     
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <TouchableOpacity onPress={() => setIntervalType('hour')}>
            <Text style={{
              color: intervalType === 'hour' ? primaryColor : mutedTextColor
            }}>
              {t('settings.hour')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setIntervalType('day')}>
            <Text style={{
              color: intervalType === 'day' ? primaryColor : mutedTextColor
            }}>
              {t('settings.day')}
            </Text>
          </TouchableOpacity>
        </View>


        <View style={styles.intervalManualRow}>
          <TextInput
            style={[styles.intervalManualInputText, { color: colors.text }]}
            keyboardType="numeric"
            value={String(intervalHours)}
            onChangeText={(val) => {
              const num = parseInt(val);
              if (!isNaN(num) && num > 0) setIntervalHours(num);
            }}
          />

          <Text style={{ color: mutedTextColor }}>
            {intervalType === 'day'
              ? t('settings.day')
              : t('settings.hour')}
          </Text>
        </View>

        <TouchableOpacity
          style={{ marginTop: 12 }}
          onPress={() => handleIntervalSelect(intervalHours)}
        >
          <Text style={{ color: primaryColor, textAlign: 'center' }}>
            {t('common.save', 'Kaydet')}
          </Text>
        </TouchableOpacity>
      </>
    )}

  </View>
  
)}
 </View>

<Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
  {t('settings.llmPreferences', 'LLM Tercihi')}
</Text>

<View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>


  <TouchableOpacity
    style={[styles.row, { borderRadius: 12, paddingVertical: 12, borderColor: llmMode === 'cloud' ? primaryColor : borderColor }]}
    onPress={() => handleLlmSelect('cloud')}
  >
    <View style={styles.llmLabelRow}>
      <Image source={cloudLlmIcon} style={[styles.llmIcon, { tintColor: colors.text }]} />
      <Text style={[styles.rowText, { color: colors.text }]}>
        {t('settings.cloud')}
      </Text>
    </View>

    {llmMode === 'cloud' && (
      <Text style={{ color: primaryColor, fontFamily: Fonts.semiBold, fontSize: 14 }}>✓</Text>
    )}
  </TouchableOpacity>

  <Text style={[styles.llmDescription, { color: mutedTextColor }]}>
    {t('settings.cloudDescription', 'Sunucuda çalışan güçlü modeller kullanır. Daha hızlı ve doğru sonuçlar verir ancak internet gerekir.')}
  </Text>



  <View style={{ marginTop: 6 }}>
    <TouchableOpacity
      style={[styles.row, { borderRadius: 12, paddingVertical: 12, borderColor: llmMode === 'local' ? primaryColor : borderColor }]}
      onPress={() => handleLlmSelect('local')}
    >
      <View style={styles.llmLabelRow}>
        <Image source={localLlmIcon} style={[styles.llmIcon, { tintColor: colors.text }]} />
        <Text style={[styles.rowText, { color: colors.text }]}>
          {t('settings.local')}
        </Text>
      </View>

      {llmMode === 'local' && (
        <Text style={{ color: primaryColor, fontFamily: Fonts.semiBold, fontSize: 14 }}>✓</Text>
      )}
    </TouchableOpacity>

    <Text style={[styles.llmDescription, { color: mutedTextColor }]}>
      {t('settings.localDescription', 'İşlemler mümkün olduğunca cihazında yapılır. Daha gizlidir fakat cihaz gücüne bağlı olarak biraz daha yavaş olabilir.')}
    </Text>
  </View>

</View>


        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.securityPrivacy')}
        </Text>
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.privacyPolicy')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>


        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.support')}
        </Text>
        <View style={[styles.card, { backgroundColor: cardBackground, borderColor }]}>
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>{t('settings.helpCenter')}</Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>{t('settings.contactSupport')}</Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>{t('settings.about')}</Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.card, styles.logoutCard, { borderColor, backgroundColor: cardBackground }]}
        >
          <Text style={[styles.logoutText, { color: dangerColor }]}>
            {t('settings.logout')}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },

  headerTitle: {
    fontSize: 25,
    fontFamily: Fonts.semiBold,
    textAlign: "center",
  },

  container: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },

  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },

  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },

  avatarText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 20,
    fontFamily: Fonts.semiBold,
  },

  profileTextContainer: {
    marginLeft: 12,
  },

  profileName: {
    fontSize: 16,
    fontWeight: "600",
    fontFamily: Fonts.semiBold,
  },

  profileEmail: {
    fontSize: 13,
    marginTop: 2,
    fontFamily: Fonts.semiBold,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 6,
    marginTop: 4,
    fontFamily: Fonts.semiBold,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    justifyContent: "space-between",
  },

  rowText: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
  },

  rowArrow: {
    fontSize: 16,
  },

  logoutCard: {
    alignItems: "center",
    justifyContent: "center",
  },

  logoutText: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: Fonts.semiBold,
  },

  flag: {
    fontSize: 20,
    marginRight: 6,
  },

  langSelected: {
    flexDirection: "row",
    alignItems: "center",
  },

  langCode: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },

  langDropdown: {
    marginTop: -4,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },

  intervalSelectorText: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
  },

  intervalDropdown: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 8,
    overflow: "hidden",
  },

  intervalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },

  intervalSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.2,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 5,
    minWidth: 90,
  },

  intervalOptionText: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },

  intervalManualRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 16,
  },

  intervalManualInput: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 1,
  },

  intervalManualInputText: {
    minWidth: 40,
    textAlign: "center",
    fontSize: 14,
    fontFamily: Fonts.semiBold,
    paddingVertical: 2,
  },

  langOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },

  langLabel: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },

  llmLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },

  llmIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
    resizeMode: "contain",
  },

  llmInfoRow: {
    marginTop: 8,
    alignItems: "flex-start",
  },

  llmInfoText: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    textDecorationLine: "underline",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },

  modalCard: {
    width: "85%",
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },

  modalTitle: {
    fontSize: 18,
    fontFamily: Fonts.semiBold,
    marginBottom: 10,
    textAlign: "center",
  },

  modalSubtitle: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
    marginBottom: 4,
  },

  modalText: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    lineHeight: 18,
  },

  modalCloseButton: {
    marginTop: 16,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: "center",
  },

  modalCloseText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },

  llmDescription: {
    fontSize: 12,
    marginTop: -6,
    marginBottom: 12,
    paddingLeft: 34,
    lineHeight: 17,
    opacity: 0.7,
    fontFamily: Fonts.medium,
  },

  defaultBadge: {
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },

  defaultBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.semiBold,
  },
});