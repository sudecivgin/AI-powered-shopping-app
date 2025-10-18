import React, { useState } from 'react';
import { View, TextInput, Button, Alert, Platform } from 'react-native';
import { register } from '../services/auth';
import type { User } from '../services/auth';

export default function RegisterScreen() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    password: '',
    email: '',
    phoneNumber: '',
  });
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    try {
      setLoading(true);
      const me: User = await register(form);      
      Alert.alert('Kayıt', `Hoş geldin, ${me.firstName ?? ''}!`);

    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        'Bir şeyler ters gitti';
      Alert.alert('Hata', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ padding: 16 }}>
      <TextInput
        placeholder="Ad"
        value={form.firstName}
        onChangeText={(t) => setForm((s) => ({ ...s, firstName: t }))}
      />
      <TextInput
        placeholder="Soyad"
        value={form.lastName}
        onChangeText={(t) => setForm((s) => ({ ...s, lastName: t }))}
      />
      <TextInput
        placeholder="E-posta"
        autoCapitalize="none"
        keyboardType="email-address"
        value={form.email}
        onChangeText={(t) => setForm((s) => ({ ...s, email: t }))}
      />
      <TextInput
        placeholder="Şifre"
        secureTextEntry
        value={form.password}
        onChangeText={(t) => setForm((s) => ({ ...s, password: t }))}
      />
      <TextInput
        placeholder="Telefon"
        keyboardType={Platform.select({ ios: 'number-pad', android: 'phone-pad' })}
        value={form.phoneNumber}
        onChangeText={(t) => setForm((s) => ({ ...s, phoneNumber: t }))}
      />
      <Button title={loading ? 'Gönderiliyor...' : 'Kaydol'} onPress={onSubmit} disabled={loading} />
    </View>
  );
}
