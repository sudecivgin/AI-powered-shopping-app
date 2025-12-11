import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import auth from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../navigation/AppNavigation';
import Fonts from '../constants/Fonts';

import { launchImageLibrary } from 'react-native-image-picker';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const userIcon = require('../assets/userIcon.png');
const mailIcon = require('../assets/mailIcon.png');
const phoneIcon = require('../assets/phoneIcon.png');
const lockIcon = require('../assets/lockIcon.png');
const securityIcon = require('../assets/securityIcon.png');
const creditIcon = require('../assets/creditIcon.png');
const deleteIcon = require('../assets/deleteIcon.png');

const AccountSettingsScreen = () => {
  const { theme, colors } = useAppTheme();
  const isDark = theme === 'dark';

  const borderColor = isDark ? '#1F2937' : '#E5E7EB';
  const cardBackground = colors.card ?? (isDark ? '#111827' : '#F3F4F6');
  const primaryColor = colors.primary ?? '#00C853';
  const dangerText = isDark ? '#FCA5A5' : '#B91C1C';

  const navigation = useNavigation<NavProp>();
  const { t } = useTranslation();

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userPhone, setUserPhone] = useState<string>('');
  const [userPhoto, setUserPhoto] = useState<string | null>(null); 

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(firebaseUser => {
      if (firebaseUser) {
        const displayName = firebaseUser.displayName || '';
        const email = firebaseUser.email || '';
        const phoneNumber = firebaseUser.phoneNumber || '';
        const photoURL = firebaseUser.photoURL || null;

        setUserName(displayName || (email ? email.split('@')[0] : ''));
        setUserEmail(email);
        setUserPhone(phoneNumber);
        setUserPhoto(photoURL);
      } else {
        setUserName('');
        setUserEmail('');
        setUserPhone('');
        setUserPhoto(null);
      }
    });

    return unsubscribe;
  }, []);

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);

      const user = auth().currentUser;

      if (!user) {
        await AsyncStorage.clear();
        navigation.reset({
          index: 0,
          routes: [{ name: 'Onboarding' }],
        });
        return;
      }

      await user.delete();

      await AsyncStorage.clear();

      navigation.reset({
        index: 0,
        routes: [{ name: 'Onboarding' }],
      });
    } catch (error: any) {
      console.log('Delete account error: ', error);

      if (error?.code === 'auth/requires-recent-login') {
        Alert.alert(
          t('accountSettings.deleteErrorTitleRecentLogin'),
          t('accountSettings.deleteErrorMessageRecentLogin'),
        );
      } else {
        Alert.alert(
          t('error'),
          t('accountSettings.deleteErrorMessageGeneric'),
        );
      }
    } finally {
      setLoading(false);
      setDeleteModalVisible(false);
    }
  };

  const handleChangePhoto = async () => {
    console.log('📸 Avatar tıklandı');

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });

      console.log('📸 ImagePicker result:', result);

      if (result.didCancel) {
        console.log('Kullanıcı seçim yapmadan kapattı');
        return;
      }

      if (result.errorCode) {
        console.log(
          '❌ ImagePicker error:',
          result.errorCode,
          result.errorMessage,
        );
        Alert.alert(
          t('error'),
          `${t('accountSettings.imagePickerErrorCodeLabel')}: ${
            result.errorCode
          }\n${t('accountSettings.imagePickerErrorMessageLabel')}: ${
            result.errorMessage ||
            t('accountSettings.imagePickerGenericError')
          }`,
        );
        return;
      }

      const asset = result.assets?.[0];
      if (!asset?.uri) {
        Alert.alert(t('error'), t('accountSettings.imagePickerGenericError'));
        return;
      }

      const uri = asset.uri;
      console.log('📸 Seçilen foto URI:', uri);

      setUserPhoto(uri);

      const user = auth().currentUser;
      if (user) {
        await user.updateProfile({ photoURL: uri });
        console.log('✅ Firebase profil fotoğrafı güncellendi');
      }
    } catch (err) {
      console.log('❌ ImagePicker try/catch error:', err);
      Alert.alert(t('error'), t('accountSettings.imagePickerGenericError'));
    }
  };

  const avatarLetter = (userName || userEmail || t('defaultUser'))
    .charAt(0)
    .toUpperCase();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={[styles.backText, { color: colors.text }]}>{'‹'}</Text>
        </TouchableOpacity>

        <Text style={[styles.topTitle, { color: colors.text }]}>
          {t('settings.manageAccount')}
        </Text>

        <TouchableOpacity
          onPress={() => {
          }}
          hitSlop={10}
        >
          <Text style={[styles.saveText, { color: primaryColor }]}>
            {t('accountSettings.save')}
          </Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentWrapper}>
          <View style={styles.profileHeader}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleChangePhoto}
              style={[
                styles.avatar,
                { backgroundColor: userPhoto ? 'transparent' : primaryColor },
              ]}
            >
              {userPhoto ? (
                <Image source={{ uri: userPhoto }} style={styles.avatarImage} />
              ) : (
                <Text style={[styles.avatarText, { color: '#FFFFFF' }]}>
                  {avatarLetter}
                </Text>
              )}
            </TouchableOpacity>


            <Text style={[styles.nameText, { color: colors.text }]}>
              {userName || t('defaultUser')}
            </Text>
            <Text style={[styles.emailText, { color: primaryColor }]}>
              {userEmail || t('accountSettings.emailNotSet')}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>
              {t('accountSettings.profileSectionTitle')}
            </Text>

            {/* Ad */}
            <View
              style={[
                styles.infoRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={userIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FFFFFF' : primaryColor },
                    ]}
                  />
                </View>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  {t('accountSettings.nameLabel')}
                </Text>
              </View>
              <Text
                style={[styles.rowValue, { color: primaryColor }]}
                numberOfLines={1}
              >
                {userName || t('accountSettings.nameNotSet')}
              </Text>
            </View>

            {/* E-posta */}
            <View
              style={[
                styles.infoRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={mailIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FFFFFF' : primaryColor },
                    ]}
                  />
                </View>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  {t('accountSettings.emailLabel')}
                </Text>
              </View>
              <Text
                style={[styles.rowValue, { color: primaryColor }]}
                numberOfLines={1}
              >
                {userEmail || t('accountSettings.emailNotSet')}
              </Text>
            </View>

            {/* Telefon */}
            <View
              style={[
                styles.infoRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={phoneIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FFFFFF' : primaryColor },
                    ]}
                  />
                </View>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  {t('accountSettings.phoneLabel')}
                </Text>
              </View>
              <Text
                style={[styles.rowValue, { color: primaryColor }]}
                numberOfLines={1}
              >
                {userPhone || t('accountSettings.phoneNotSet')}
              </Text>
            </View>
          </View>

          {/* GÜVENLİK */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>
              {t('accountSettings.securitySectionTitle')}
            </Text>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.actionRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
              onPress={() => navigation.navigate('ChangePassword')}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={lockIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FFFFFF' : primaryColor },
                    ]}
                  />
                </View>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  {t('settings.changePassword')}
                </Text>
              </View>
              <Text style={[styles.arrowText, { color: primaryColor }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* AYARLAR */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>
              {t('accountSettings.settingsSectionTitle')}
            </Text>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.actionRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
              onPress={() => {
                // navigation.navigate('PrivacySettings' as never);
              }}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={securityIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FFFFFF' : primaryColor },
                    ]}
                  />
                </View>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  {t('accountSettings.privacySettings')}
                </Text>
              </View>
              <Text style={[styles.arrowText, { color: primaryColor }]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={[
                styles.actionRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
              onPress={() => {
                // navigation.navigate('Subscription' as never);
              }}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={creditIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FFFFFF' : primaryColor },
                    ]}
                  />
                </View>
                <Text style={[styles.rowLabel, { color: colors.text }]}>
                  {t('accountSettings.subscriptionInfo')}
                </Text>
              </View>
              <Text style={[styles.arrowText, { color: primaryColor }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* DİĞER – HESABI SİL */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>
              {t('accountSettings.otherSectionTitle')}
            </Text>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.deleteRow,
                {
                  backgroundColor: cardBackground,
                  borderColor,
                  borderWidth: StyleSheet.hairlineWidth,
                },
              ]}
              onPress={() => setDeleteModalVisible(true)}
            >
              <View style={styles.rowLeft}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.background },
                  ]}
                >
                  <Image
                    source={deleteIcon}
                    style={[
                      styles.iconImage,
                      { tintColor: isDark ? '#FCA5A5' : '#DC2626' },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.deleteTextLabel,
                    { color: dangerText },
                  ]}
                >
                  {t('accountSettings.deleteAccount')}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* HESAP SİL MODALI */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t('accountSettings.deleteModalTitle')}
            </Text>

            <Text style={[styles.modalMessage, { color: colors.text }]}>
              {t('accountSettings.deleteModalIntro')}
            </Text>

            <View style={styles.bulletList}>
              <Text style={[styles.bulletItem, { color: colors.text }]}>
                {t('accountSettings.deleteBullet1')}
              </Text>
              <Text style={[styles.bulletItem, { color: colors.text }]}>
                {t('accountSettings.deleteBullet2')}
              </Text>
              <Text style={[styles.bulletItem, { color: colors.text }]}>
                {t('accountSettings.deleteBullet3')}
              </Text>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.cancelButton,
                  {
                    borderColor: isDark ? '#ffffff55' : '#00000022',
                  },
                ]}
                disabled={loading}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text
                  style={[
                    styles.modalButtonText,
                    { color: colors.text },
                  ]}
                >
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.confirmDeleteButton,
                ]}
                disabled={loading}
                onPress={handleConfirmDelete}
              >
                <Text
                  style={[
                    styles.modalButtonText,
                    { color: '#FFFFFF' },
                  ]}
                >
                  {loading
                    ? t('accountSettings.deleting')
                    : t('accountSettings.confirmDelete')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default AccountSettingsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 8,
    justifyContent: 'space-between',
  },
  backText: {
    fontSize: 22,
    fontFamily: Fonts.semiBold,
  },
  topTitle: {
    fontSize: 18,
    fontFamily: Fonts.semiBold,
  },
  saveText: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  contentWrapper: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    overflow: 'hidden', // 🔹 Fotoğraf dışarı taşmasın
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarText: {
    fontSize: 30,
    fontFamily: Fonts.semiBold,
  },
  changePhotoHint: {
    fontSize: 11,
    marginBottom: 6,
    fontFamily: Fonts.regular ?? Fonts.semiBold,
  },
  nameText: {
    fontSize: 18,
    fontFamily: Fonts.semiBold,
  },
  emailText: {
    marginTop: 4,
    fontSize: 13,
    fontFamily: Fonts.regular ?? Fonts.semiBold,
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 13,
    marginBottom: 8,
    fontFamily: Fonts.semiBold,
  },
  infoRow: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionRow: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  iconImage: {
    width: 22,
    height: 22,
    resizeMode: 'contain',
  },
  rowLabel: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
  rowValue: {
    fontSize: 13,
    fontFamily: Fonts.regular ?? Fonts.semiBold,
    marginLeft: 8,
  },
  arrowText: {
    fontSize: 18,
    marginLeft: 8,
  },
  deleteRow: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  deleteTextLabel: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: Fonts.semiBold,
    marginBottom: 10,
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: Fonts.regular ?? Fonts.semiBold,
    marginBottom: 8,
  },
  bulletList: {
    marginBottom: 20,
  },
  bulletItem: {
    fontSize: 13,
    fontFamily: Fonts.regular ?? Fonts.semiBold,
    marginBottom: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    marginLeft: 10,
  },
  cancelButton: {
    borderWidth: 1,
  },
  confirmDeleteButton: {
    backgroundColor: '#D32F2F',
  },
  modalButtonText: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
});
