import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, FlatList,
  ActivityIndicator, StyleSheet, Keyboard,
  SafeAreaView, TouchableOpacity, Animated,
  Platform
} from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import Icon from 'react-native-vector-icons/Ionicons'; 
import { fetchScrapedProducts } from '../services/scrape';
import type { BackendProduct } from '../types/product';
import ProductCard from '../components/ProductCard';
import Fonts from '../constants/Fonts';

import { addToHistory, getHistory, type SearchHistoryItem } from '../storage/searchHistory';
import { useAppTheme } from '../theme/ThemeContext';
import Colors from '../constants/Colors';
import { useTranslation } from 'react-i18next';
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
  return new Intl.NumberFormat('tr-TR', { 
    style: 'currency', 
    currency: currency || 'TRY',
    minimumFractionDigits: 0 
  }).format(n);
}

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const inFlightRef = useRef(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    (async () => {
      const list = await getHistory();
      setHistory([...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)));
    })();
  }, [fadeAnim]);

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

    if (!u) {
      setError(t('home.errors.emptyUrl'));
      inFlightRef.current = false;
      return;
    }

    if (!u.startsWith('http')) {
      // Buradaki sabit metni JSON'daki key ile değiştirdik
      setError(t('home.errors.urlPrefix'));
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
        duration: 3000,
        floating: true,
        icon: 'success',
        titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
        textStyle: { fontFamily: Fonts.semiBold, fontSize: RFValue(12) },
      });

      await addToHistory(u);
      const list = await getHistory();
      setHistory([...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)));
    } catch (e: any) {
      setError(t('home.errors.requestFailed'));
      // Catch bloğuna bildirim ekledik
      showMessage({
        message: t('notifications.analysisFailedTitle'),
        description: t('notifications.analysisFailedDesc'),
        type: 'danger',
        duration: 3000,
      });
    } finally {
      setLoading(false);
      setShowSuggestions(false);
      inFlightRef.current = false;
    }
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
      <Animated.View style={[s.container, { opacity: fadeAnim }]}>
        
        {/* Header Section - Sabit metinler t() ile değiştirildi */}
        <View style={s.headerContainer}>
        
        </View>

        {/* Input Card */}
        <View style={[s.inputCard, { backgroundColor: colors.card, shadowColor: colors.text }]}>
          <Icon name="link-outline" size={22} color={colors.primary} style={s.searchIcon} />
          <TextInput
            value={url}
            onChangeText={tVal => { 
                setUrl(tVal); 
                setShowSuggestions(tVal.length > 0); 
                if(error) setError('');
            }}
            placeholder={t('home.inputPlaceholder')}
            placeholderTextColor={colors.text + '55'}
            style={[s.input, { color: colors.text }]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="search"
            onFocus={() => setShowSuggestions(true)}
            onSubmitEditing={loading ? undefined : onAnalyze}
          />
          {url.length > 0 && (
            <TouchableOpacity onPress={() => { setUrl(''); setShowSuggestions(false); }}>
              <Icon name="close-circle" size={20} color={colors.text + '44'} />
            </TouchableOpacity>
          )}
        </View>

        {/* Floating Suggestions */}
        {showSuggestions && history.length > 0 && (
          <View style={[s.suggestBox, { backgroundColor: colors.card, borderColor: colors.primary + '22' }]}>
            {/* JSON'da settings altında değil home altında olmalı veya genel bir key kullanılmalı */}
            <Text style={[s.suggestTitle, { color: colors.primary }]}>{t('settings.dataUsage').toUpperCase() /* Örn: GEÇMİŞ */}</Text>
            {history.slice(0, 3).map((it, idx) => (
              <TouchableOpacity key={it.id || idx} style={s.suggestItem} onPress={() => onPickHistory(it.value)}>
                <Icon name="time-outline" size={16} color={colors.text + '66'} />
                <Text numberOfLines={1} style={[s.suggestText, { color: colors.text }]}>{it.value}</Text>
                <Icon name="arrow-forward" size={14} color={colors.text + '22'} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Loading State */}
        {loading && (
          <View style={s.loadingWrapper}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[s.analyzing, { color: colors.text }]}>{t('home.analyzing')}</Text>
          </View>
        )}

        {/* Error Badge */}
        {!!error && !loading && (
          <View style={s.errorContainer}>
            <Icon name="alert-circle-outline" size={20} color={Colors.danger} />
            <Text style={[s.err, { color: Colors.danger }]}>{error}</Text>
          </View>
        )}

        {/* Summary Badge */}
        {!loading && !error && !!sorted.length && (
          <View style={[s.summaryContainer, { backgroundColor: colors.primary + '10' }]}>
            <Icon name="checkmark-circle-outline" size={18} color={colors.primary} />
            <Text style={[s.summary, { color: colors.text }]}>
              {t('home.summary', { count: sorted.length })}
              <Text style={{ color: colors.primary }}> {formatPrice(cheapest?.price, cheapest?.currency)}</Text>
            </Text>
          </View>
        )}

        {/* Product List */}
        {!loading && !error && (
          <FlatList
            data={sorted}
            keyExtractor={(it, i) => it.productUrl + i}
            renderItem={({ item }) => <ProductCard item={item} />}
            contentContainerStyle={s.listPadding}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={s.emptyState}>
                <View style={[s.emptyIconCircle, { backgroundColor: colors.card }]}>
                  <Icon name="search-outline" size={50} color={colors.primary + '33'} />
                </View>
                <Text style={[s.emptyTitle, { color: colors.text }]}>{t('home.emptySearchTitle')}</Text>
                <Text style={[s.emptySub, { color: colors.text + '77' }]}>{t('home.emptyText')}</Text>
              </View>
            }
          />
        )}
      </Animated.View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20 },
  headerContainer: { marginTop: Platform.OS === 'ios' ? 20 : 40, marginBottom: 25 },
title: { 
  fontFamily: Fonts.bold,
  fontSize: RFValue(18),
  letterSpacing: -0.5,
  textAlign: 'center'
}, 
  inputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 55,
    borderRadius: 16,
    paddingHorizontal: 16,
    elevation: 4,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    marginBottom: 5,
  },
  searchIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: Fonts.semiBold, fontSize: RFValue(14) },
  suggestBox: { borderRadius: 15, padding: 15, marginTop: 10, borderWidth: 1, zIndex: 10 },
  suggestTitle: { fontFamily: Fonts.bold, fontSize: RFValue(10), letterSpacing: 1, marginBottom: 8, opacity: 0.6 },
  suggestItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.3, borderBottomColor: '#ccc3' },
  suggestText: { flex: 1, fontFamily: Fonts.medium, fontSize: RFValue(12), marginHorizontal: 10 },
  loadingWrapper: { alignItems: 'center', marginTop: 50 },
  analyzing: { marginTop: 12, fontFamily: Fonts.bold, fontSize: RFValue(14) },
  errorContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 15, gap: 6 },
  err: { fontFamily: Fonts.semiBold, fontSize: RFValue(13) },
  summaryContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12, marginTop: 15, gap: 8 },
  summary: { fontFamily: Fonts.bold, fontSize: RFValue(12) },
  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 100 },
  emptyIconCircle: { width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  emptyTitle: { fontFamily: Fonts.bold, fontSize: RFValue(17) },
  emptySub: { fontFamily: Fonts.medium, fontSize: RFValue(12), textAlign: 'center', marginTop: 6, paddingHorizontal: 40 },
  listPadding: { paddingBottom: 100, paddingTop: 10 },
});