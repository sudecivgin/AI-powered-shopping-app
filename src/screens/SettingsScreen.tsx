import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme/ThemeContext';
import Fonts from '../constants/Fonts';

import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext';

import {
  getLlmMode,
  setLlmMode as setLlmModeService,
  type LlmMode,
} from '../services/llm';

export default function SettingsScreen() {
  const { theme, colors, toggleTheme } = useAppTheme();
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();

  const cardBackground = (colors as any).card ?? (isDark ? '#111827' : '#F3F4F6');
  const borderColor = (colors as any).border ?? (isDark ? '#1F2937' : '#E5E7EB');
  const mutedTextColor = (colors as any).muted ?? (isDark ? '#9CA3AF' : '#6B7280');
  const dangerColor = (colors as any).danger ?? '#EF4444';
  const primaryColor = (colors as any).primary ?? colors.text;

  const [llmMode, setLlmModeState] = useState<LlmMode>('cloud');

  useEffect(() => {
    const current = getLlmMode();
    setLlmModeState(current);
  }, []);

  const handleLlmSelect = async (mode: LlmMode) => {
    setLlmModeState(mode);
    await setLlmModeService(mode);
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
            <View style={[styles.avatar, { backgroundColor: mutedTextColor }]}>
              <Text style={styles.avatarText}>S</Text>
            </View>
            <View style={styles.profileTextContainer}>
              <Text style={[styles.profileName, { color: colors.text }]}>
                Sude Çıvgın
              </Text>
              <Text style={[styles.profileEmail, { color: mutedTextColor }]}>
                sudecivgin2@gmail.com
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.manageAccount')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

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
            onPress={() => setLanguage(language === 'en' ? 'tr' : 'en')}
          >
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.language')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>
              {language === 'en' ? 'English' : 'Türkçe'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.row}>
            <Text style={[styles.rowText, { color: colors.text }]}>
              {t('settings.dataUsage')}
            </Text>
            <Text style={[styles.rowArrow, { color: mutedTextColor }]}>{'>'}</Text>
          </TouchableOpacity>
        </View>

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
    <View style={{ flex: 1, marginRight: 12 }}>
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
    <View style={{ flex: 1, marginRight: 12 }}>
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
</View>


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
});
