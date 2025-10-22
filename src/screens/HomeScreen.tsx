import React, { useMemo, useState } from 'react';
import {
  View, Text, TextInput, FlatList,
  ActivityIndicator, StyleSheet, Keyboard, SafeAreaView, Platform
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { fetchScrapedProducts } from '../services/scrape';
import type { BackendProduct } from '../types/product';
import ProductCard from '../components/ProductCard';
import Fonts from '../constants/Fonts';
import Colors from '../constants/Colors';

function formatPrice(n?: number, currency?: string) {
  if (typeof n !== 'number') return '';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: currency || 'TRY' }).format(n);
}

export default function HomeScreen() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<BackendProduct[]>([]);

  const sorted = useMemo(
    () => [...products].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)),
    [products]
  );

  const onAnalyze = async () => {
    setError('');
    const u = url.trim();
    if (!u) { setError('Please enter a product URL.'); return; }

    try {
      setLoading(true);
      Keyboard.dismiss();
      const data = await fetchScrapedProducts(u);
      setProducts(data);
      if (!data.length) setError('Sonuç dönmedi.');
    } catch (e: any) {
      setError('İstek başarısız. Base URL/port/CORS kontrol et.');
      console.log('scrape err:', e?.message);
    } finally {
      setLoading(false);
    }
  };

  const cheapest = sorted[0];

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.h1}>Product Analysis</Text>

        <View style={s.row}>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="Enter the product URL..."
            placeholderTextColor="#7a7a7a"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="search"
            blurOnSubmit
            enablesReturnKeyAutomatically
            onSubmitEditing={onAnalyze}
            onKeyPress={(e) => {
              if (Platform.OS === 'android' && e.nativeEvent.key === 'Enter') onAnalyze();
            }}
            style={s.input}
          />
        </View>

        {loading && (
          <View style={{ alignItems: 'center', marginTop: 16 }}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={s.analyzing}>Analyzing…</Text>
          </View>
        )}

        {!!error && !loading && <Text style={s.err}>{error}</Text>}

        {!loading && !error && !!sorted.length && (
          <Text style={s.summary}>
            {sorted.length} sonuç · En düşük: {formatPrice(cheapest?.price, cheapest?.currency)}
          </Text>
        )}

        {!loading && !error && (
          <FlatList
            data={sorted}
            keyExtractor={(it, i) => it.productUrl + i}
            renderItem={({ item }) => <ProductCard item={item} />}
            contentContainerStyle={{ paddingBottom: 28 }}
            ListEmptyComponent={<Text style={s.empty}>The results will be listed here.</Text>}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0d0f14' },
  container: {
    flex: 1,
    backgroundColor: '#0d0f14',
    paddingHorizontal: 16,
    paddingTop: 60, 
  },
  h1: {
    fontSize: RFValue(20),
    fontFamily: Fonts.semiBold, 
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 20,
  },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: '#2a2e36',
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: Fonts.bold, // 👈 Onboarding açıklama fontu gibi
    fontSize: RFValue(15),
    color: '#e6e6e6',
    backgroundColor: '#141821',
  },
  err: {
    color: '#ff6b6b',
    marginTop: 8,
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
  },
  analyzing: {
    color: '#9aa0a6',
    marginTop: 8,
    fontFamily: Fonts.bold,
  },
  summary: {
    color: '#9aa0a6',
    marginBottom: 8,
    marginTop: 8,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  empty: {
    color: '#9aa0a6',
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
    marginTop: 20,
  },
});
