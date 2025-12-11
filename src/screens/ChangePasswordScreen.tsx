import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import auth from '@react-native-firebase/auth';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../navigation/AppNavigation';
import Fonts from '../constants/Fonts';

type NavProp = NativeStackNavigationProp<RootStackParamList, 'ChangePassword'>;

const ChangePasswordScreen = () => {
  const { colors } = useAppTheme();
  const navigation = useNavigation<NavProp>();
  const { t } = useTranslation();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordAgain, setNewPasswordAgain] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !newPasswordAgain) {
      Alert.alert(t('warning'), t('changePasswordScreen.fillAllFields'));
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(t('warning'), t('changePasswordScreen.minLength'));
      return;
    }

    if (newPassword !== newPasswordAgain) {
      Alert.alert(t('warning'), t('changePasswordScreen.passwordsNotMatch'));
      return;
    }

    try {
      setLoading(true);

      const user = auth().currentUser;

      if (!user || !user.email) {
        setLoading(false);
        Alert.alert(t('error'), t('changePasswordScreen.noSession'));
        return;
      }

      const credential = auth.EmailAuthProvider.credential(
        user.email,
        currentPassword,
      );

      await user.reauthenticateWithCredential(credential);

      await user.updatePassword(newPassword);

      Alert.alert(t('info'), t('changePasswordScreen.success'), [
        {
          text: t('common.ok'),
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      console.log('Change password error: ', error);

      let messageKey: string = 'changePasswordScreen.genericError';

      if (error.code === 'auth/wrong-password') {
        messageKey = 'changePasswordScreen.wrongCurrent';
      } else if (error.code === 'auth/weak-password') {
        messageKey = 'changePasswordScreen.weakPassword';
      } else if (error.code === 'auth/requires-recent-login') {
        messageKey = 'changePasswordScreen.requiresRecentLogin';
      }

      Alert.alert(t('error'), t(messageKey));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={[styles.backText, { color: colors.text }]}>{'‹'}</Text>
        </TouchableOpacity>

        <Text style={[styles.topTitle, { color: colors.text }]}>
          {t('changePasswordScreen.title')}
        </Text>

        <View style={{ width: 22 }} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.label, { color: colors.text }]}>
          {t('changePasswordScreen.currentLabel')}
        </Text>
        <TextInput
          style={[
            styles.input,
            { borderColor: colors.card, color: colors.text },
          ]}
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder={t('changePasswordScreen.currentPlaceholder')}
          placeholderTextColor="#6B7280"
          autoCapitalize="none"
        />

        <Text style={[styles.label, { color: colors.text }]}>
          {t('changePasswordScreen.newLabel')}
        </Text>
        <TextInput
          style={[
            styles.input,
            { borderColor: colors.card, color: colors.text },
          ]}
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder={t('changePasswordScreen.newPlaceholder')}
          placeholderTextColor="#6B7280"
          autoCapitalize="none"
        />

        <Text style={[styles.label, { color: colors.text }]}>
          {t('changePasswordScreen.newAgainLabel')}
        </Text>
        <TextInput
          style={[
            styles.input,
            { borderColor: colors.card, color: colors.text },
          ]}
          secureTextEntry
          value={newPasswordAgain}
          onChangeText={setNewPasswordAgain}
          placeholder={t('changePasswordScreen.newAgainPlaceholder')}
          placeholderTextColor="#6B7280"
          autoCapitalize="none"
        />

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={handleChangePassword}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>
            {loading
              ? t('changePasswordScreen.updating')
              : t('changePasswordScreen.updateButton')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default ChangePasswordScreen;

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
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  label: {
    fontSize: 14,
    marginTop: 10,
    marginBottom: 4,
    fontFamily: Fonts.semiBold,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 8,
    fontFamily: Fonts.semiBold,
  },
  button: {
    marginTop: 16,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Fonts.semiBold,
  },
});
