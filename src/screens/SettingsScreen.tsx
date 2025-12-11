import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Image,
  Modal,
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

// 🔹 Firebase Auth
import auth from '@react-native-firebase/auth';

const cloudLlmIcon = require('../assets/cloudllm.png');
const localLlmIcon = require('../assets/localLlm.png');

// 🔹 Root stack tipimiz
type RootNav = NativeStackNavigationProp<RootStackParamList>;

export default function SettingsScreen() {
  const { theme, colors, toggleTheme } = useAppTheme();
  const navigation = useNavigation<RootNav>(); // ✅ RootStack tipinde

  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();

  const cardBackground = colors.card;
  const borderColor = isDark ? '#1F2937' : '#E5E7EB';
  const mutedTextColor = isDark ? '#9CA3AF' : '#6B7280';
  const dangerColor = colors.danger;
  const primaryColor = colors.primary;

  const [llmMode, setLlmModeState] = useState<LlmMode>('cloud');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [llmInfoVisible, setLlmInfoVisible] = useState(false);

  // 🔹 Kullanıcı bilgileri (Firebase Auth)
  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null);

  useEffect(() => {
    const current = getLlmMode();
    setLlmModeState(current);
  }, []);

  // 🔹 Firebase'den kullanıcı bilgisini dinle
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(firebaseUser => {
      if (firebaseUser) {
        const displayName = firebaseUser.displayName || '';
        const email = firebaseUser.email || '';
        const photoURL = firebaseUser.photoURL || null;

        // İsim yoksa email'in @ öncesini kullan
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

  const handleLlmSelect = async (mode: LlmMode) => {
    setLlmModeState(mode);
    await setLlmModeService(mode);
  };

  // ✅ Manage Account → root stack’teki AccountSettings ekranına git
  const handleManageAccountPress = () => {
    navigation.navigate('AccountSettings');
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
        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBackground,
              borderColor,
            },
          ]}
        >
          <View style={styles.profileRow}>
            {/* 🔹 Profil Foto / Avatar */}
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

          <TouchableOpacity
            style={styles.row}
            onPress={handleManageAccountPress}
            activeOpacity={0.8}
          >
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.manageAccount')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        {/* Appearance */}
        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.appearance')}
        </Text>

        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBackground,
              borderColor,
            },
          ]}
        >
          <View style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.darkMode')}
            </Text>
            <Switch value={isDark} onValueChange={toggleTheme} />
          </View>
        </View>

        {/* App Preferences */}
        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.appPreferences')}
        </Text>

        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBackground,
              borderColor,
            },
          ]}
        >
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
              <Text style={styles.flag}>
                {language === 'en' ? '🇬🇧' : '🇹🇷'}
              </Text>
              <Text style={[styles.langCode, { color: mutedTextColor }]}>
                {language === 'en' ? 'EN' : 'TR'}
              </Text>
            </View>
          </TouchableOpacity>

          {langMenuOpen && (
            <View
              style={[
                styles.langDropdown,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                },
              ]}
            >
              <TouchableOpacity
                style={styles.langOption}
                onPress={() => {
                  setLanguage('tr');
                  setLangMenuOpen(false);
                }}
              >
                <Text style={styles.flag}>🇹🇷</Text>
                <Text style={[styles.langLabel, { color: colors.text }]}>
                  Türkçe
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.langOption}
                onPress={() => {
                  setLanguage('en');
                  setLangMenuOpen(false);
                }}
              >
                <Text style={styles.flag}>🇬🇧</Text>
                <Text style={[styles.langLabel, { color: colors.text }]}>
                  English
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.dataUsage')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        {/* LLM Preferences */}
        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.llmPreferences', 'LLM Tercihi')}
        </Text>

        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBackground,
              borderColor,
            },
          ]}
        >
          {/* Cloud LLM */}
          <TouchableOpacity
            style={[
              styles.row,
              {
                borderRadius: 12,
                paddingVertical: 12,
                borderColor: llmMode === 'cloud' ? primaryColor : borderColor,
                marginBottom: 8,
              },
            ]}
            onPress={() => handleLlmSelect('cloud')}
          >
            <View style={styles.llmLabelRow}>
              <Image
                source={cloudLlmIcon}
                style={[styles.llmIcon, { tintColor: colors.text }]}
              />
              <Text style={[styles.rowText, { color: colors.text }]}>
                {t('settings.cloud')}
              </Text>
            </View>

            {llmMode === 'cloud' && (
              <Text
                style={{
                  color: primaryColor,
                  fontFamily: Fonts.semiBold,
                  fontSize: 14,
                }}
              >
                ✓
              </Text>
            )}
          </TouchableOpacity>

          {/* Local LLM */}
          <TouchableOpacity
            style={[
              styles.row,
              {
                borderRadius: 12,
                paddingVertical: 12,
                borderColor: llmMode === 'local' ? primaryColor : borderColor,
              },
            ]}
            onPress={() => handleLlmSelect('local')}
          >
            <View style={styles.llmLabelRow}>
              <Image
                source={localLlmIcon}
                style={[styles.llmIcon, { tintColor: colors.text }]}
              />
              <Text style={[styles.rowText, { color: colors.text }]}>
                {t('settings.local')}
              </Text>
            </View>

            {llmMode === 'local' && (
              <Text
                style={{
                  color: primaryColor,
                  fontFamily: Fonts.semiBold,
                  fontSize: 14,
                }}
              >
                ✓
              </Text>
            )}
          </TouchableOpacity>

          {/* LLM daha fazla bilgi */}
          <View style={styles.llmInfoRow}>
            <TouchableOpacity
              onPress={() => setLlmInfoVisible(true)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.llmInfoText,
                  { color: primaryColor },
                ]}
              >
                {t('settings.llmMoreInfo')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Security & Privacy */}
        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.securityPrivacy')}
        </Text>

        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBackground,
              borderColor,
            },
          ]}
        >
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.changePassword')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.privacyPolicy')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        {/* Support */}
        <Text style={[styles.sectionTitle, { color: mutedTextColor }]}>
          {t('settings.support')}
        </Text>

        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBackground,
              borderColor,
            },
          ]}
        >
          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.helpCenter')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.contactSupport')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.about')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[
            styles.card,
            styles.logoutCard,
            {
              borderColor,
              backgroundColor: cardBackground,
            },
          ]}
        >
          <Text style={[styles.logoutText, { color: dangerColor }]}>
            {t('settings.logout')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* LLM Bilgi Modali */}
      <Modal
        visible={llmInfoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLlmInfoVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: cardBackground, borderColor },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t('settings.llmInfoTitle', 'LLM Modu Hakkında')}
            </Text>

            <Text style={[styles.modalSubtitle, { color: colors.text }]}>
              {t('settings.cloud', 'Cloud LLM')}
            </Text>
            <Text style={[styles.modalText, { color: mutedTextColor }]}>
              {t(
                'settings.cloudDescription',
                '• İşlemler sunucu tarafında çalışır.\n• Genellikle daha güçlü modeller ve daha iyi sonuçlar sağlar.\n• İnternet bağlantısı gerektirir ve veri transferi yapılır.',
              )}
            </Text>

            <Text
              style={[styles.modalSubtitle, { color: colors.text, marginTop: 12 }]}
            >
              {t('settings.local', 'Local LLM')}
            </Text>
            <Text style={[styles.modalText, { color: mutedTextColor }]}>
              {t(
                'settings.localDescription',
                '• İşlemler mümkün olduğunca cihazında veya yerel ağında yapılır.\n• Gizlilik açısından avantaj sağlar, veri dışarıya daha az çıkar.\n• Performans, cihaz gücüne ve kurulu modele göre değişir.',
              )}
            </Text>

            <TouchableOpacity
              style={[styles.modalCloseButton, { backgroundColor: primaryColor }]}
              onPress={() => setLlmInfoVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalCloseText}>
                {t('common.ok', 'Tamam')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    fontFamily: Fonts.semiBold,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
  },
  container: { flex: 1 },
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
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 🔹 Profil foto için stil
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 20,
    fontFamily: Fonts.semiBold,
  },
  profileTextContainer: { marginLeft: 12 },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  profileEmail: {
    fontSize: 13,
    marginTop: 2,
    fontFamily: Fonts.semiBold,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 6,
    marginTop: 4,
    fontFamily: Fonts.semiBold,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    justifyContent: 'space-between',
  },
  rowText: {
    fontSize: 15,
    fontFamily: Fonts.semiBold,
  },
  rowArrow: { fontSize: 16 },
  logoutCard: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.semiBold,
  },
  flag: {
    fontSize: 20,
    marginRight: 6,
  },
  langSelected: {
    flexDirection: 'row',
    alignItems: 'center',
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
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  langLabel: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
  llmLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  llmIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
    resizeMode: 'contain',
  },
  llmInfoRow: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
  llmInfoText: {
    fontSize: 13,
    fontFamily: Fonts.semiBold,
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '85%',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: Fonts.semiBold,
    marginBottom: 10,
    textAlign: 'center',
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
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
});
