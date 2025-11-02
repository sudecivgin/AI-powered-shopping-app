import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, TextInput, FlatList,
  ActivityIndicator, StyleSheet, Keyboard,
  SafeAreaView, Platform, TouchableOpacity
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { fetchScrapedProducts } from '../services/scrape';
import type { BackendProduct } from '../types/product';
import ProductCard from '../components/ProductCard';
import Fonts from '../constants/Fonts';
import Colors from '../constants/Colors';
import { addToHistory, getHistory, type SearchHistoryItem } from '../storage/searchHistory';

function isValidUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatPrice(n?: number, currency?: string) {
  if (typeof n !== 'number') return '';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: currency || 'TRY' }).format(n);
}

export default function HomeScreen() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    (async () => setHistory(await getHistory()))();
  }, []);

  const sorted = useMemo(
    () => [...products].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)),
    [products]
  );

  const onAnalyze = async () => {
    setError('');
    const u = url.trim();
    if (!u) { setError('Please enter a product link.'); return; }
    if (!isValidUrl(u)) { setError('Please enter a valid URL (e.g., https://www.trendyol.com/...).'); return; }

    try {
      setLoading(true);
      Keyboard.dismiss();

      await addToHistory(u);
      setHistory(await getHistory());

      const data = await fetchScrapedProducts(u);
      setProducts(data);
      if (!data.length) setError('No results returned.');
    } catch (e: any) {
      setError('Request failed. Check Base URL/port/CORS.');
      console.log('scrape err:', e?.message);
    } finally {
      setLoading(false);
      setShowSuggestions(false);
    }
  };

  const onPickHistory = (value: string) => {
    setUrl(value);
    setShowSuggestions(false);
  };

  const cheapest = sorted[0];

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <View style={s.row}>
          <TextInput
            value={url}
            onChangeText={t => {
              setUrl(t);
              if (t.length > 0) setShowSuggestions(true);
            }}
            placeholder="Paste the product link here..."
            placeholderTextColor="#7a7a7a"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="search"
            blurOnSubmit
            enablesReturnKeyAutomatically
            onFocus={() => setShowSuggestions(true)}
            onSubmitEditing={onAnalyze}
            onKeyPress={(e) => {
              if (Platform.OS === 'android' && e.nativeEvent.key === 'Enter') onAnalyze();
            }}
            style={s.input}
          />
        </View>

        {showSuggestions && history.length > 0 && (
          <View style={s.suggestBox}>
            {history.map(it => (
              <TouchableOpacity key={it.id} onPress={() => onPickHistory(it.value)}>
                <Text style={s.suggestText}>{it.value}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {loading && (
          <View style={{ alignItems: 'center', marginTop: 16 }}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={s.analyzing}>Analyzing…</Text>
          </View>
        )}

        {!!error && !loading && <Text style={s.err}>{error}</Text>}

        {!loading && !error && !!sorted.length && (
          <Text style={s.summary}>
            {sorted.length} results · Lowest price: {formatPrice(cheapest?.price, cheapest?.currency)}
          </Text>
        )}

        {!loading && !error && (
          <FlatList
            data={sorted}
            keyExtractor={(it, i) => it.productUrl + i}
            renderItem={({ item }) => <ProductCard item={item} />}
            contentContainerStyle={{ paddingBottom: 28 }}
            ListEmptyComponent={<Text style={s.empty}>Results will appear here.</Text>}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#0d0f14',
  },
  container: {
    flex: 1,
    backgroundColor: '#0d0f14',
    paddingHorizontal: 16,
    paddingTop: 60,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    marginTop: 20,
  },
  input: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: '#2a2e36',
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: Fonts.bold,
    fontSize: RFValue(15),
    color: '#e6e6e6',
    backgroundColor: '#141821',
  },
  suggestBox: {
    backgroundColor: '#141821',
    borderWidth: 1,
    borderColor: '#2a2e36',
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
  },
  suggestText: {
    color: '#e6e6e6',
    fontFamily: Fonts.bold,
    fontSize: RFValue(13),
    paddingVertical: 6,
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
