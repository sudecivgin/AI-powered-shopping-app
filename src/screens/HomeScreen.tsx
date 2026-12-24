import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, FlatList,
  ActivityIndicator, StyleSheet, Keyboard,
  TouchableOpacity, Animated, Platform
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { Image } from 'react-native';
import { getLlmMode } from "../services/llm";
import { useJobStore } from "../stores/jobStore";
import { useJobPolling } from "../hooks/useJobPolling";
import { api } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";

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

const PROMPT_CARDS = (t: any) => [
  { emoji: '📱', text: t('home.prompts.iphoneExample') },
  { emoji: '🧹', text: t('home.prompts.dysonExample') },
  { emoji: '💻', text: t('home.prompts.macbookExample') },
];
export default function HomeScreen() {
const { language } = useLanguage();
const jobId = useJobStore((s) => s.jobId);
const jobStatus = useJobStore((s) => s.status);
const jobResult = useJobStore((s) => s.result);
const setJob = useJobStore((s) => s.setJob);

useJobPolling({ intervalMs: 3000, stopWhenCompleted: true });

const { theme, colors } = useAppTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const inFlightRef = useRef(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const inputAnim = useRef(new Animated.Value(0)).current;
  const isDark = theme === 'dark' || (theme === 'system' && colors.background === '#0a0f15');
  const borderColor = isDark ? '#1F2937' : '#E5E7EB';
  const mutedTextColor = isDark ? '#9CA3AF' : '#6B7280';
  const [mode, setMode] = useState<'link' | 'ai'>('link');
  const isAiLoading = mode === 'ai' && jobStatus !== 'completed';
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<BackendProduct[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1, duration: 700, useNativeDriver: true,
      }),
      Animated.timing(inputAnim, {
        toValue: 1, duration: 600, delay: 200, useNativeDriver: true,
      }),
    ]).start();

    (async () => {
      const list = await getHistory();
      setHistory([...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)));
    })();
  }, []);

const sorted = [...products].sort((a, b) => {
  const priceA = a.price && a.price > 0 ? a.price : Infinity;
  const priceB = b.price && b.price > 0 ? b.price : Infinity;
  return priceA - priceB;
});

  useEffect(() => {
  if (jobStatus === "completed" && jobResult) {
    console.log("AI RESULT:", jobResult);
const products = Array.isArray(jobResult?.result)
  ? jobResult.result
  : Array.isArray(jobResult?.result?.products)
  ? jobResult.result.products
  : Array.isArray(jobResult)
  ? jobResult
  : [];

    const mapped = products.map((p: any) => ({
  productName: p.name ?? p.productName ?? "Ürün",
  price: typeof p.price === "number" ? p.price : 0,
  productUrl: p.url ?? p.productUrl ?? "",
  platformName: p.platform ?? p.platformName ?? "",
  category: "AI",
  productPlatformId: p.productPlatformId ?? p.id ?? p.url ?? p.productUrl ?? "",
  productId: p.productId ?? p.id ?? "",
  imageUrl: p.imageUrl ?? p.image ?? "",
  currency: p.currency ?? "TRY",
  lastPriceCheckedAt: p.lastPriceCheckedAt ?? null,
  favoriteId: p.favoriteId ?? null,
}));

    setProducts(mapped);
  }
  console.log("JOB STATUS:", jobStatus);
  console.log("JOB RESULT:", jobResult);
  console.log("AI RAW:", jobResult);
}, [jobStatus, jobResult]); 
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

    if (mode === 'link') {
      if (!u.startsWith('http')) {
        setError(t('home.errors.urlPrefix'));
        inFlightRef.current = false;
        return;
      }
      if (!isValidUrl(u)) {
        setError(t('home.errors.invalidUrl'));
        inFlightRef.current = false;
        return;
      }
    }

    setLoading(true);
    Keyboard.dismiss();

    try {
      let data: BackendProduct[] = [];
     if (mode === 'link') {
  data = await fetchScrapedProducts(u);
} else {

  const llmMode = getLlmMode();

  let jobId;

  if (llmMode === "local") {
    const res = await api.post("/api/ProductScraping/local-search", {
      input: u,
      language
    });
    jobId = res.data.jobId;
  } else {
    const res = await api.post("/api/ProductScraping/cloud-search", {
      input: u,
      language
    });
    jobId = res.data.jobId;
  }

  setJob(jobId, "pending");

  return;
}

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
      });

      await addToHistory(u);
      const list = await getHistory();
      setHistory([...list].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)));
    } catch (e: any) {
      console.log("❌ FULL ERROR:", e.response?.data || e.message); 
      setError(t('home.errors.requestFailed'));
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

  const inputTranslateY = inputAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
      <Animated.View style={[s.container, { opacity: fadeAnim }]}>
<Text style={[s.appTitle, { color: colors.text }]}>
  PRISLY
</Text>
        
        <Animated.View style={[
          s.tabRow,
          { backgroundColor: colors.card, borderColor },
          { opacity: inputAnim, transform: [{ translateY: inputTranslateY }] }
        ]}>
          <TouchableOpacity
            onPress={() => setMode('link')}
            style={[
              s.tabBtn,
              mode === 'link' && [s.tabBtnActive, { backgroundColor: colors.background }]
            ]}
          >
            <Icon
              name="link-outline"
              size={17}
              color={mode === 'link' ? colors.primary : mutedTextColor}
              style={{ marginRight: 5 }}
            />
          <Text style={[s.tabText, { color: mode === 'link' ? colors.text : mutedTextColor }]}>
  {t('home.tabs.link')}
</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMode('ai')}
            style={[
              s.tabBtn,
              mode === 'ai' && [s.tabBtnActive, { backgroundColor: colors.background }]
            ]}
          >
           
              <Image
    source={require('../assets/icons/bot.png')}
    style={{
      width: 17,
      height: 17,
      marginRight: 5,
      tintColor: mode === 'ai' ? colors.primary : mutedTextColor
    }}
  />

<Text style={[s.tabText, { color: mode === 'ai' ? colors.text : mutedTextColor }]}>
  {t('home.tabs.ai')}
</Text>
           
            
          </TouchableOpacity>
        </Animated.View>

  
        <Animated.View style={[
          s.inputCard,
          { backgroundColor: colors.card, borderColor },
          { opacity: inputAnim, transform: [{ translateY: inputTranslateY }] }
        ]}>
          <Icon
            name={mode === 'link' ? 'link-outline' : 'sparkles-outline'}
            size={20}
            color={colors.primary}
            style={s.searchIcon}
          />
          <TextInput
            value={url}
            onChangeText={tVal => {
              setUrl(tVal);
              setShowSuggestions(tVal.length > 0);
              if (error) setError('');
            }}
            placeholder={
              mode === 'link'
                ? t('home.inputPlaceholder')
   : t('home.ai.placeholder')
            }
            placeholderTextColor={mutedTextColor}
            style={[s.input, { color: colors.text }]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={mode === 'link' ? 'url' : 'default'}
            returnKeyType="search"
            onFocus={() => setShowSuggestions(true)}
            onSubmitEditing={loading ? undefined : onAnalyze}
          />
          {url.length > 0 && (
            <TouchableOpacity onPress={() => { setUrl(''); setShowSuggestions(false); }}>
              <Icon name="close-circle" size={20} color={mutedTextColor} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[s.aiBadge, { backgroundColor: colors.background, borderColor: colors.primary + '44' }]}
            onPress={onAnalyze}
          >
            <Text style={[s.aiBadgeText, { color: colors.primary }]}>{t('home.ai.badge')}</Text>
          </TouchableOpacity>
        </Animated.View>


        {showSuggestions && history.length > 0 && (
          <View style={[s.suggestBox, { backgroundColor: colors.card, borderColor }]}>
         <Text style={[s.suggestTitle, { color: colors.primary }]}>
  {t('home.recentSearches', 'SON ARAMALAR')}
</Text>
            {history.slice(0, 3).map((it, idx) => (
              <TouchableOpacity
                key={it.id || idx}
                style={[s.suggestItem, { borderBottomColor: borderColor }]}
                onPress={() => onPickHistory(it.value)}
              >
                <Icon name="time-outline" size={15} color={mutedTextColor} />
                <Text numberOfLines={1} style={[s.suggestText, { color: colors.text }]}>
                  {it.value}
                </Text>
                <Icon name="arrow-forward" size={13} color={mutedTextColor} />
              </TouchableOpacity>
            ))}
          </View>
        )}


{mode === 'ai' && !loading && products.length === 0 && (
    <View style={[s.aiCardOuter, { borderColor: colors.primary, shadowColor: colors.primary }]}>
    <View style={[s.aiCardInner, { backgroundColor: colors.card }]}>
      
      <Text style={[s.aiCardTitle, { color: colors.text }]}>
        ✨ {t('home.ai.title')}
      </Text>

      <Text style={[s.aiCardSub, { color: mutedTextColor }]}>
        {t('home.ai.description')}
      </Text>

    </View>
  </View>
)}
        
       
{mode === 'ai' && !loading && products.length === 0 && (
    <View style={s.promptSection}>
    <Text style={[s.promptSectionTitle, { color: colors.text }]}>
      {t('home.ai.promptTitle')}
    </Text>

    <View style={s.promptRow}>
      {PROMPT_CARDS(t).map((card, idx) => (
        <TouchableOpacity
          key={idx}
          style={[s.promptCard, { backgroundColor: colors.card, borderColor }]}
          onPress={() => setUrl(card.text)}
        >
          <Text style={s.promptEmoji}>{card.emoji}</Text>
          <Text style={[s.promptText, { color: mutedTextColor }]}>
            {card.text}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
)}


{(loading || isAiLoading) && (
            <View style={s.loadingWrapper}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[s.analyzing, { color: mutedTextColor }]}>
              {t('home.analyzing')}
            </Text>
          </View>
        )}


        {!!error && !loading && (
          <View style={s.errorContainer}>
            <Icon name="alert-circle-outline" size={18} color={Colors.danger} />
            <Text style={[s.err, { color: Colors.danger }]}>{error}</Text>
          </View>
        )}

      
{mode === 'link' && !loading && !error && !!sorted.length && (          <View style={[s.summaryContainer, { backgroundColor: colors.primary + '11' }]}>
            <Icon name="checkmark-circle-outline" size={16} color={colors.primary} />
            <Text style={[s.summary, { color: colors.text }]}>
              {t('home.summary', { count: sorted.length })}
              <Text style={{ color: colors.primary }}>
                {' '}{formatPrice(cheapest?.price, cheapest?.currency)}
              </Text>
            </Text>
          </View>
        )}


{!(loading || isAiLoading) && !error && products.length > 0 && (
      <FlatList
    data={sorted}
    keyExtractor={(item, index) => `${item.productUrl}-${index}`} // 🔥 duplicate key fix
    renderItem={({ item }) => (
      <ProductCard
        item={item}
        onFavoriteChange={() => setProducts(prev => [...prev])}
        hidePrice={mode === 'ai'} 
      />
    )}
    contentContainerStyle={s.listPadding}
    showsVerticalScrollIndicator={false}
    ListEmptyComponent={
      <View style={s.emptyState}>
        <View style={[s.emptyIconCircle, { backgroundColor: colors.card }]}>
          <Icon name="search-outline" size={50} color={colors.primary + '33'} />
        </View>
        <Text style={[s.emptyTitle, { color: colors.text }]}>
          {t('home.emptySearchTitle')}
        </Text>
        <Text style={[s.emptySub, { color: mutedTextColor }]}>
          {t('home.emptyText')}
        </Text>
      </View>
    }
  />
)}


      </Animated.View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: {
    flex: 1,
  },

  container: {
    flex: 1,
    paddingHorizontal: 18,
  },

  appTitle: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(22),
    textAlign: "center",
    letterSpacing: 1.5,
  },

  tabRow: {
    flexDirection: "row",
    marginTop: Platform.OS === "ios" ? 12 : 28,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
  },

  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 11,
  },

  tabBtnActive: {
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    elevation: 3,
  },

  tabText: {
    fontFamily: Fonts.semiBold,
    fontSize: RFValue(13),
  },

  inputCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 56,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 8,
  },

  searchIcon: {
    marginRight: 10,
  },

  input: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: RFValue(13),
  },

  aiBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    marginLeft: 8,
  },

  aiBadgeText: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(12),
  },

  suggestBox: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },

  suggestTitle: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(9),
    letterSpacing: 1.5,
    marginBottom: 8,
    opacity: 0.8,
  },

  suggestItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 0.5,
  },

  suggestText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: RFValue(12),
    marginHorizontal: 10,
  },

  aiCardOuter: {
    marginTop: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    elevation: 6,
  },

  aiCardInner: {
    borderRadius: 19,
    padding: 22,
    alignItems: "center",
  },

  aiCardTitle: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(16),
    marginBottom: 8,
    textAlign: "center",
  },

  aiCardSub: {
    fontFamily: Fonts.medium,
    fontSize: RFValue(13),
    textAlign: "center",
    lineHeight: 20,
  },

  promptSection: {
    marginTop: 22,
  },

  promptSectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(14),
    marginBottom: 12,
  },

  promptRow: {
    flexDirection: "row",
    gap: 8,
  },

  promptCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 90,
    justifyContent: "flex-start",
  },

  promptEmoji: {
    fontSize: 18,
    marginBottom: 6,
  },

  promptText: {
    fontFamily: Fonts.medium,
    fontSize: RFValue(11),
    lineHeight: 16,
  },

  loadingWrapper: {
    alignItems: "center",
    marginTop: 60,
  },

  analyzing: {
    marginTop: 14,
    fontFamily: Fonts.bold,
    fontSize: RFValue(14),
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
    gap: 6,
  },

  err: {
    fontFamily: Fonts.semiBold,
    fontSize: RFValue(13),
  },

  summaryContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 15,
    gap: 8,
  },

  summary: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(12),
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 100,
  },

  emptyIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: RFValue(17),
  },

  emptySub: {
    fontFamily: Fonts.medium,
    fontSize: RFValue(12),
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: 40,
  },

  listPadding: {
    paddingBottom: 100,
    paddingTop: 10,
  },
});