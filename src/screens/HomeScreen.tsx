import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, FlatList,
  ActivityIndicator, StyleSheet, Keyboard,
  SafeAreaView, TouchableOpacity
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import { fetchScrapedProducts } from '../services/scrape';
import type { BackendProduct } from '../types/product';
import ProductCard from '../components/ProductCard';
import Fonts from '../constants/Fonts';

import { addToHistory, getHistory, type SearchHistoryItem } from '../storage/searchHistory';
import { useAppTheme } from '../theme/ThemeContext';
import Colors from '../constants/Colors';
import { useTranslation } from 'react-i18next';

// ✅ EKLE: toast/popup
import { showMessage } from 'react-native-flash-message';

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
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const inFlightRef = useRef(false);

  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    (async () => {
      const list = await getHistory();
      setHistory([...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)));
    })();
  }, []);

  const sorted = useMemo(
    () => [...products].sort((a, b) => (a.price ?? 0) - (b.price ?? 0)),
    [products]
  );
  const cheapest = sorted[0];

  const onPickHistory = (value: string) => {
    setUrl(value);
    setShowSuggestions(false);
  };

  const onAnalyze = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    setError('');
    const u = url.trim();

    if (!u.startsWith('http')) {
      setError('Tam Trendyol linkini yapıştırmalısın (https://...)');
      inFlightRef.current = false;
      return;
    }

    if (!u) {
      setError(t('home.errors.emptyUrl'));
      inFlightRef.current = false;
      return;
    }

    if (!isValidUrl(u)) {
      setError(t('home.errors.invalidUrl'));
      inFlightRef.current = false;
      return;
    }

    setLoading(true);
    Keyboard.dismiss();

    try {
      const data = await fetchScrapedProducts(u);
      setProducts(data);

      if (!Array.isArray(data) || data.length === 0) {
        setError(t('home.errors.noResults'));
        return;
      }
showMessage({
  message: t('notifications.analysisDoneTitle'),
  description: t('notifications.analysisDoneDesc', { count: data.length }),
  type: 'success',
  duration: 3600,
  floating: true,
  icon: 'success',
  titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
  textStyle: { fontFamily: Fonts.semiBold, fontSize: RFValue(12) },
  style: {
    borderRadius: 16,
    marginTop: 10,
    marginHorizontal: 12,
    paddingVertical: 12,
  },
});


      await addToHistory(u);
      const list = await getHistory();
      setHistory([...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)));
    } catch (e: any) {
      console.log('❌ REQUEST FAILED:', e?.message);
      console.log('❌ STATUS:', e?.response?.status);
      console.log('❌ DATA:', e?.response?.data);

      setError(t('home.errors.requestFailed'));

      // ✅ DOĞRU YER: hata olduğunda
      showMessage({
        message: 'İnceleme başarısız ❌',
        description: 'Bağlantı veya URL kaynaklı bir sorun olabilir.',
        type: 'danger',
        duration: 2500,
      });
    } finally {
      setLoading(false);
      setShowSuggestions(false);
      inFlightRef.current = false;
    }
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
      <View style={[s.container, { backgroundColor: colors.background }]}>

        <View style={s.row}>
          <TextInput
            value={url}
            onChangeText={tVal => { setUrl(tVal); setShowSuggestions(tVal.length > 0); }}
            placeholder={t('home.inputPlaceholder')}
            placeholderTextColor={colors.text + '88'}
            style={[
              s.input,
              {
                backgroundColor: colors.card,
                color: colors.text,
                borderColor: colors.card,
              },
            ]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="search"
            onFocus={() => setShowSuggestions(true)}
            onSubmitEditing={loading ? undefined : onAnalyze}
          />
        </View>

        {showSuggestions && history.length > 0 && (
          <View style={[s.suggestBox, { backgroundColor: colors.card, borderColor: colors.card }]}>
            {history.map(it => (
              <TouchableOpacity key={it.id} disabled={loading} onPress={() => onPickHistory(it.value)}>
                <Text style={[s.suggestText, { color: colors.text }]}>{it.value}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {loading && (
          <View style={{ alignItems: 'center', marginTop: 16 }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[s.analyzing, { color: colors.text }]}>{t('home.analyzing')}</Text>
          </View>
        )}

        {!!error && !loading && (
          <Text style={[s.err, { color: Colors.danger }]}>{error}</Text>
        )}

        {!loading && !error && !!sorted.length && (
          <Text style={[s.summary, { color: colors.text }]}>
            {t('home.summary', { count: sorted.length })}{' '}
            {formatPrice(cheapest?.price, cheapest?.currency)}
          </Text>
        )}

        {!loading && !error && (
          <FlatList
            data={sorted}
            keyExtractor={(it, i) => it.productUrl + i}
            renderItem={({ item }) => <ProductCard item={item} />}
            contentContainerStyle={{ paddingBottom: 28 }}
            ListEmptyComponent={
              <Text style={[s.empty, { color: colors.text }]}>{t('home.emptyText')}</Text>
            }
            showsVerticalScrollIndicator={false}
          />
        )}

      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 60 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12, marginTop: 20 },
  input: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: Fonts.bold,
    fontSize: RFValue(15),
  },
  suggestBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
  },
  suggestText: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(13),
    paddingVertical: 6,
  },
  err: {
    marginTop: 8,
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
  },
  analyzing: {
    marginTop: 8,
    fontFamily: Fonts.bold,
  },
  summary: {
    marginBottom: 8,
    marginTop: 8,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  empty: {
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
    marginTop: 20,
  },
});
