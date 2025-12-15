import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Image,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../lib/api'; 
import ProductCard from '../components/ProductCard'; 
import Fonts from '../constants/Fonts'; 
import type { BackendProduct } from '../types/product'; 
import { getFavorites, type FavItem } from '../storage/favorites'; 
import {
  compareProducts,
  compareProductsLocal,
  getLlmMode,
  type LocalLlmProductPayload,
  type CompareResponse,
} from '../services/llm'; 
import { useAppTheme } from '../theme/ThemeContext'; 
import { useTranslation } from 'react-i18next'; 

const chatIcon = require('../assets/chatIcon.png'); 

// ===========================
//  LLM / TEXT HELPERS
// ===========================

function extractJsonCandidate(text: string): string {
  const fence = /json([\s\S]*?)```/i.exec(text);
  if (fence?.[1]) return fence[1].trim();
  const anyFence = /```([\s\S]*?)```/i.exec(text);
  if (anyFence?.[1]) return anyFence[1].trim();
  return text.trim();
}

function safeParseLLM(text?: string): any | null {
  if (!text) return null;
  const candidate = extractJsonCandidate(text);
  try {
    const parsed = JSON.parse(candidate);
    if (typeof parsed === 'string') {
      try {
        return JSON.parse(parsed);
      } catch {
        return parsed;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeLLMResult(result: CompareResponse | null): CompareResponse | null {
  if (!result) return null;

  if ((result as any).products || (result as any).comparison) return result;

  const parsed = safeParseLLM((result as any).raw_text);
  if (!parsed) return result;

  const root: any = (parsed as any).response ?? parsed;
  const products = Array.isArray(root.products) ? root.products : undefined;
  const comparison = root.comparison ?? undefined;

  if (products || comparison) {
    return { products, comparison, raw_text: undefined } as any;
  }

  return result;
}

function stripCodeFences(input?: string): string {
  if (!input) return '';
  return input.replace(/```[\s\S]*?```/g, '').trim();
}

function pickComparisonText(r: CompareResponse | null): string | null {
  if (!r) return null;
  const anyComp: any = (r as any).comparison;

  if (typeof anyComp === 'string' && anyComp.trim().length > 0) {
    return stripCodeFences(anyComp);
  }

  if (typeof (r as any).raw_text === 'string') {
    const t = stripCodeFences((r as any).raw_text);
    return t.length ? t : null;
  }

  if (
    anyComp &&
    typeof anyComp === 'object' &&
    typeof anyComp.summary === 'string'
  ) {
    const t = stripCodeFences(anyComp.summary);
    return t.length ? t : null;
  }

  return null;
}

// ===========================
//  LOCAL FALLBACK TEXT
// ===========================

function buildLocalComparisonText(items: FavItem[]): string | null {
  if (!items || items.length < 2) return null;

  const [a, b] = items;
  if (!a || !b) return null;

  const aName = a.productName ?? 'Ürün A';
  const bName = b.productName ?? 'Ürün B';

  const aPrice = parsePriceLike(a.price as any);
  const bPrice = parsePriceLike(b.price as any);
  const aCur = mapCurrency(a.currency);
  const bCur = mapCurrency(b.currency);

  if (aPrice == null || bPrice == null) {
    return `${aName} ve ${bName} için fiyat bilgisi eksik olduğu için net bir kıyas yapılamıyor.`;
  }

  if (aCur !== bCur) {
    return `${aName} (${formatPrice(aPrice, aCur)}) ve ${bName} (${formatPrice(
      bPrice,
      bCur,
    )}) farklı para biriminde listelenmiş. Doğrudan kıyas yapmak doğru olmayabilir.`;
  }

  const cheaperIsA = aPrice < bPrice;
  const diff = Math.abs(aPrice - bPrice);
  const pct = (diff / Math.min(aPrice, bPrice)) * 100;

  const cheaperName = cheaperIsA ? aName : bName;
  const expensiveName = cheaperIsA ? bName : aName;
  const cheaperPrice = cheaperIsA ? aPrice : bPrice;

  const lines: string[] = [
    `• ${cheaperName} ${formatPrice(cheaperPrice, aCur)} ile ${expensiveName}’dan daha ucuz.`,
    `• Fiyat farkı: ${formatPrice(diff, aCur)} (~%${pct.toFixed(1)}).`,
    `• Platformlar: ${a.platformName || '—'} vs ${b.platformName || '—'}.`,
    `• Ürün bağlantıları:`,
    `   - ${aName}: ${a.productUrl}`,
    `   - ${bName}: ${b.productUrl}`,
  ];

  return lines.join('\n');
}

// ===========================
//  PRICE / CURRENCY HELPERS
// ===========================

function mapCurrency(cur?: string) {
  if (!cur) return 'TRY';
  const c = String(cur).toUpperCase();
  if (c.includes('TL') || c === 'TRY') return 'TRY';
  if (c.includes('USD') || c === '$') return 'USD';
  if (c.includes('EUR') || c.includes('EURO') || c === '€') return 'EUR';
  return 'TRY';
}

function parsePriceLike(val: number | string): number | null {
  if (typeof val === 'number' && isFinite(val)) return val;
  const s = String(val)
    .replace(/[^\d,.\-]/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const n = Number(s);
  return isFinite(n) ? n : null;
}

function formatPrice(n?: number | string, currency?: string) {
  if (n === undefined || n === null) return '—';
  const num = parsePriceLike(n);
  if (num === null) return String(n);
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: mapCurrency(currency),
  }).format(num);
}

// ===========================
//  SMALL COMPONENTS
// ===========================

function FeatureList({
  f,
  textColor,
}: {
  f?: Record<string, string> | string[];
  textColor?: string;
}) {
  if (!f) return null;

  const list = Array.isArray(f)
    ? f
    : Object.entries(f).map(([k, v]) => `${k}: ${v}`);

  return (
    <View style={{ marginTop: 8 }}>
      {list.map((line, i) => (
        <Text
          key={`${String(line)}-${i}`}
          style={[
            cs.featureItem,
            { color: textColor ?? cs.featureItem.color },
          ]}
        >
          • {String(line)}
        </Text>
      ))}
    </View>
  );
}

// ===========================
//  CHAT MODAL
// ===========================

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

function ChatModal({
  visible,
  onClose,
  sessionId,
}: {
  visible: boolean;
  onClose: () => void;
  summaryText: string | null; 
  sessionId: string | null;
}) {
  const [sending, setSending] = useState(false);
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (visible) return;
    setMessages([]);
    setInput('');
    setSending(false);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, visible]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: trimmed,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');

    if (!sessionId) {
      setMessages(prev => [
        ...prev,
        {
          id: `${Date.now()}-no-session`,
          role: 'assistant',
          text:
            'Sohbet oturumu başlatılamadı (sessionId yok). Karşılaştırma sonrası tekrar deneyin.',
        },
      ]);
      return;
    }

    try {
      setSending(true);

      const resp = await api.post('/api/ProductCompare/chat', {
        sessionId,
        message: trimmed,
      });

      const data = resp.data;

      let assistantText: string | null = null;

      // Yanıtı parse etme mantığı
      // 1) Backend direkt {data:"..."} dönüyorsa
      if (typeof data?.data === 'string') {
        assistantText = data.data;
      }

      // 2) Backend {response:"{...}"} gibi dönüyorsa parse et
      if (!assistantText && typeof data?.response === 'string') {
        try {
          const parsed = JSON.parse(data.response);
          assistantText =
            parsed?.data ??
            parsed?.reply ??
            parsed?.answer ??
            data.response;
        } catch {
          assistantText = data.response;
        }
      }

      // 3) En son çare: sadece message alanı varsa onu kullan
      if (!assistantText && typeof data?.message === 'string') {
        assistantText = data.message;
      }

      if (!assistantText) assistantText = 'AI yanıtı alınamadı.';

      setMessages(prev => [
        ...prev,
        { id: `${Date.now()}-ai`, role: 'assistant', text: String(assistantText) },
      ]);
    } catch (error: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `${Date.now()}-error`,
          role: 'assistant',
          text:
            error?.response?.data?.message ??
            error?.message ??
            'Sohbet isteği gönderilirken hata oluştu.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      transparent
    >
      <View style={cs.chatBackdrop}>
        <View style={[cs.chatSheet, { backgroundColor: colors.card }]}>
          <View style={cs.chatHeader}>
            <Text style={[cs.chatTitle, { color: colors.text }]}>
              {t('favorites.aiChatTitle', 'LLM Chat')}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={[cs.close, { color: colors.primary }]}>
                {t('common.close')}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollRef}
            style={cs.chatScroll}
            contentContainerStyle={cs.chatScrollContent}
            keyboardShouldPersistTaps="handled"
            overScrollMode="never"
          >
            {messages.map(m => (
              <View
                key={m.id}
                style={[
                  cs.chatBubble,
                  m.role === 'user' ? cs.chatBubbleUser : cs.chatBubbleAssistant,
                ]}
              >
                <Text
                  style={[
                    cs.chatBubbleText,
                    { color: m.role === 'user' ? colors.background : colors.text },
                  ]}
                >
                  {String(m.text)}
                </Text>
              </View>
            ))}
            {sending && (
              <View style={[cs.chatBubble, cs.chatBubbleAssistant, { flexDirection: 'row', gap: 6, alignItems: 'center' }]}>
                <ActivityIndicator size="small" color={colors.text} />
                <Text style={[cs.chatBubbleText, { color: colors.text }]}>
                  {t('favorites.waitingForResponse', 'Yanıt bekleniyor...')}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={[cs.chatInputRow, { borderColor: colors.card }]}>
            <TextInput
              style={[cs.chatInput, { color: colors.text }]}
              placeholder={t('favorites.aiChatPlaceholder', 'Sorunu buraya yaz...')}
              placeholderTextColor="#6b7280"
              value={input}
              onChangeText={setInput}
              multiline
            />
            <TouchableOpacity
              style={[
                cs.chatSendButton,
                {
                  backgroundColor: colors.primary,
                  opacity: input.trim() && !sending ? 1 : 0.5,
                },
              ]}
              disabled={!input.trim() || sending}
              onPress={handleSend}
            >
              <Text style={[cs.chatSendText, { color: colors.background }]}>
                {sending ? '…' : '➤'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ===========================
//  COMPARE MODAL
// ===========================

function CompareModal({
  visible,
  items,
  result,
  loading,
  onClose,
}: {
  visible: boolean;
  items: FavItem[];
  result: CompareResponse | null;
  loading: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const [showChat, setShowChat] = useState(false);

  const norm = normalizeLLMResult(result);
  const sessionId =
    (norm as any)?.sessionId ?? (result as any)?.sessionId ?? null;

  // Karşılaştırma metnini LLM sonucundan (normalize edilmiş) veya yerel fallback'ten al
  const comparisonText = useMemo(() => {
    const localText = buildLocalComparisonText(items);
    const llmBase = norm ?? result;
    const llmText = pickComparisonText(llmBase);
    return llmText || localText || null;
  }, [items, norm, result]);

  if (!visible) return null;

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent
        onRequestClose={onClose}
      >
        <View style={[cs.backdrop, { backgroundColor: '#0009' }]}>
          <View
            style={[
              cs.sheet,
              {
                backgroundColor: colors.card,
                paddingBottom: 12 + insets.bottom,
              },
            ]}
          >
            <View style={cs.sheetHeader}>
              <Text style={[cs.sheetTitle, { color: colors.text }]}>
                {loading
                  ? t('favorites.comparing')
                  : t('favorites.modalTitle', { count: items.length })}
              </Text>
              <TouchableOpacity onPress={onClose}>
                <Text style={[cs.close, { color: colors.primary }]}>
                  {t('common.close')}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={cs.vScroll}
              contentContainerStyle={cs.vScrollContent}
              showsVerticalScrollIndicator
              nestedScrollEnabled
            >
              {/* Karşılaştırılan Ürün Kartları */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={cs.cards}
                nestedScrollEnabled
                overScrollMode="never"
              >
                {items.map(item => (
                  <View
                    key={item.productUrl}
                    style={[
                      cs.card,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.card,
                      },
                    ]}
                  >
                    {!!item.imageUrl && (
                      <Image source={{ uri: item.imageUrl }} style={cs.img} />
                    )}

                    <Text
                      numberOfLines={2}
                      style={[cs.name, { color: colors.text }]}
                    >
                      {String(item.productName ?? '')}
                    </Text>

                    <Text style={[cs.price, { color: colors.primary }]}>
                      {formatPrice(item.price, item.currency)}
                    </Text>

                    {!!item.platformName && (
                      <Text style={[cs.platform, { color: colors.text }]}>
                        {String(item.platformName)}
                      </Text>
                    )}
                  </View>
                ))}
              </ScrollView>

              <View style={[cs.hr, { backgroundColor: colors.card }]} />

              {/* LLM Ürün Detayları */}
              {norm && (
                <View style={{ gap: 8 }}>
                  {Array.isArray((norm as any).products) &&
                    (norm as any).products.length > 0 && (
                      <View style={{ gap: 8 }}>
                        <Text
                          style={[
                            cs.blockTitle,
                            { color: colors.text, marginBottom: 4 },
                          ]}
                        >
                          {t('favorites.aiHighlights')}
                        </Text>

                        {(norm as any).products.map((p: any, i: number) => (
                          <View
                            key={String(i)}
                            style={[
                              cs.aiCard,
                              {
                                backgroundColor: colors.background,
                                borderColor: colors.card,
                                marginBottom: 8,
                              },
                            ]}
                          >
                            <Text style={[cs.aiName, { color: colors.text }]}>
                              {String(p?.name ?? `Product ${i + 1}`)}
                            </Text>

                            {!!p?.price && (
                              <Text style={[cs.aiLine, { color: colors.text }]}>
                                Price:{' '}
                                <Text
                                  style={[
                                    cs.aiValue,
                                    { color: colors.primary },
                                  ]}
                                >
                                  {formatPrice(p.price, p.currency)}
                                </Text>
                              </Text>
                            )}

                            {!!p?.rating && (
                              <Text style={[cs.aiLine, { color: colors.text }]}>
                                Rating:{' '}
                                <Text
                                  style={[
                                    cs.aiValue,
                                    { color: colors.primary },
                                  ]}
                                >
                                  {String(p.rating)}
                                </Text>
                              </Text>
                            )}

                            {!!p?.summary && (
                              <Text
                                style={[cs.aiSummary, { color: colors.text }]}
                              >
                                {String(p.summary)}
                              </Text>
                            )}

                            <FeatureList
                              f={p?.features}
                              textColor={colors.text + '99'}
                            />
                          </View>
                        ))}
                      </View>
                    )}
                </View>
              )}

              {/* Karşılaştırma Özeti */}
              {comparisonText && (
                <>
                  <Text style={[cs.blockTitle, { color: colors.text, marginTop: 8 }]}>
                    {t('favorites.comparisonSummary', 'Karşılaştırma Özeti')}
                  </Text>

                  <View style={[cs.aiCard, { backgroundColor: colors.background }]}>
                    <Text style={{ color: colors.text, fontSize: 13 }}>
                      {/* comparisonText zaten string olmalı */}
                      {typeof comparisonText === 'string'
                        ? comparisonText
                        : ''} 
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>

            {/* Chat Butonu */}
            <TouchableOpacity
              style={[
                cs.chatFab,
                {
                  backgroundColor: colors.primary,
                  bottom: 12 + insets.bottom,
                },
              ]}
              onPress={() => setShowChat(true)}
              activeOpacity={0.85}
            >
              <Image
                source={chatIcon}
                style={[cs.chatFabIcon, { tintColor: colors.background }]}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Chat Modalı */}
      <ChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        summaryText={comparisonText}
        sessionId={sessionId}
      />
    </>
  );
}

// ===========================
//  ANA BİLEŞEN
// ===========================

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useTranslation();

  const load = useCallback(async () => {
    const list = await getFavorites();
    setFavorites(list);
  }, []);

  // İlk yükleme ve her focus'ta veriyi yükle
  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggleSelect = (item: FavItem) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(item.productUrl)) next.delete(item.productUrl);
      else next.add(item.productUrl);
      return next;
    });
  };

  const selectionMode = selected.size > 0;
  const canCompare = selected.size >= 2;
  const empty = favorites.length === 0;

  const chosen = useMemo(
    () => favorites.filter(p => selected.has(p.productUrl)),
    [favorites, selected],
  );

  const onCompare = async () => {
    if (!canCompare || submitting) return;

    try {
      setSubmitting(true);
      setResult(null);

      const chosenItems = favorites.filter(f => selected.has(f.productUrl));
      const urls = chosenItems.map(f => f.productUrl);

      const mode = getLlmMode();
      let resp: CompareResponse;

      if (mode === 'local') {
        // Yerel LLM modu için payload hazırlığı
        const localProducts: LocalLlmProductPayload[] = chosenItems.map(p => ({
          name: p.productName ?? 'Unnamed product',
          price: String(p.price ?? ''),
          description: String(
            (p as any).productDescription ??
            `${p.productName ?? 'Ürün'} - ${p.platformName ?? ''} - ${p.productUrl}`,
          ),
          platform: p.platformName ?? 'unknown',
        }));

        resp = await compareProductsLocal(localProducts);
      } else {
        // Uzak LLM API çağrısı
        resp = await compareProducts(urls);
      }

      // Backend'den hata payload'ı gelirse yakala
      const detail = (resp as any)?.data?.detail || (resp as any)?.detail;
      if (detail) throw new Error(String(detail));

      setResult(resp);
      setShowCompare(true);
    } catch (e: any) {
      Alert.alert(t('common.error'), e?.message ?? t('favorites.compareError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      style={[s.safe, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <FlatList
        data={favorites}
        keyExtractor={item => item.productUrl}
        renderItem={({ item }) => (
          // ProductCard varsayımsal bir bileşendir
          <ProductCard
            item={item as unknown as BackendProduct}
            selectable={selectionMode}
            selected={selected.has(item.productUrl)}
            onToggleSelect={() => toggleSelect(item)}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        ListHeaderComponent={
          <View style={s.header}>
            <View style={s.titleRow}>
              <Text style={[s.title, { color: colors.text }]}>
                {selectionMode
                  ? t('favorites.selectedCount', { count: selected.size })
                  : t('favorites.title')}
              </Text>

              {selectionMode && (
                <TouchableOpacity
                  onPress={() => setSelected(new Set())}
                  style={[s.cancelBtn, { backgroundColor: colors.card }]}
                >
                  <Text style={[s.cancelText, { color: colors.primary }]}>
                    {t('common.cancel')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {empty && (
              <Text style={[s.muted, { color: colors.text }]}>
                {t('favorites.emptyText')}
              </Text>
            )}
          </View>
        }
      />

      {/* Karşılaştırma FAB butonu */}
      {selectionMode && (
        <TouchableOpacity
          activeOpacity={canCompare ? 0.7 : 1}
          onPress={onCompare}
          style={[
            s.fab,
            { backgroundColor: colors.primary },
            (!canCompare || submitting) && s.fabDisabled,
          ]}
          disabled={!canCompare || submitting}
        >
          <Text style={[s.fabText, { color: colors.background }]}>
            {submitting ? t('favorites.comparing') : t('favorites.compare')}
          </Text>
          <Text
            style={[
              s.fabCount,
              { backgroundColor: colors.background, color: colors.text },
            ]}
          >
            {selected.size}
          </Text>
        </TouchableOpacity>
      )}

      {/* ✅ Ana ekran overlay loading (Karşılaştırma gönderildiğinde) */}
      {submitting && (
        <View style={s.loadingOverlay}>
          <View style={[s.loadingBox, { backgroundColor: colors.card }]}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[s.loadingText, { color: colors.text }]}>
              {t('favorites.waitingForResponse', 'Yanıt bekleniyor...')}
            </Text>
          </View>
        </View>
      )}

      {/* ✅ Compare modal */}
      <CompareModal
        visible={showCompare}
        items={chosen}
        result={result}
        loading={submitting} // Submitting state'i burada da kullanılabilir (ilk modal açılırken loading göstermek için)
        onClose={() => setShowCompare(false)}
      />
    </SafeAreaView>
  );
}

// ===========================
//  STYLES
// ===========================

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0d0f14' },
  header: { paddingHorizontal: 16, paddingTop: 8, marginBottom: 8 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontFamily: Fonts.semiBold,
    textAlign: 'center',
  },
  cancelBtn: {
    position: 'absolute',
    right: 0,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  cancelText: { fontSize: 14, fontFamily: Fonts.semiBold },
  list: { paddingBottom: 96, paddingHorizontal: 16 },
  muted: {
    color: '#9aa0a6',
    textAlign: 'center',
    fontFamily: Fonts.semiBold,
    marginBottom: 8,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 6,
  },
  fabDisabled: { opacity: 0.4 },
  fabText: { color: '#fff', fontWeight: '800' },
  fabCount: {
    color: '#0d0f14',
    fontWeight: '900',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },

  loadingOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: { fontFamily: Fonts.semiBold, fontSize: 13 },
});

const cs = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#0009',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    overflow: 'hidden',
    height: '92%',
    position: 'relative',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: { fontFamily: Fonts.semiBold, fontSize: 18 },
  close: { fontFamily: Fonts.semiBold, fontSize: 14 },

  vScroll: { flex: 1 },
  vScrollContent: { paddingBottom: 16 },

  cards: { gap: 12, paddingVertical: 6 },
  card: {
    width: 150,
    backgroundColor: '#151a23',
    borderWidth: 4,
    borderColor: '#232a35',
    borderRadius: 12,
    padding: 10,
    height: 200,
  },
  img: {
    width: '100%',
    height: 90,
    borderRadius: 8,
    backgroundColor: '#1e2430',
  },
  name: { fontFamily: Fonts.semiBold, fontSize: 13 },
  price: { fontFamily: Fonts.semiBold, fontSize: 14, marginBottom: 2 },
  platform: { fontFamily: Fonts.semiBold, fontSize: 12 },

  hr: { height: 1, marginVertical: 12, opacity: 0.6 },

  blockTitle: { fontFamily: Fonts.semiBold, fontSize: 14, marginBottom: 4 },

  aiCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  aiName: { fontFamily: Fonts.semiBold, fontSize: 15 },
  aiLine: { marginBottom: 4 },
  aiValue: {},
  aiSummary: { marginTop: 4, marginBottom: 2 },
  featureItem: { color: '#9aa0a6', marginBottom: 2, fontSize: 12 },

  chatFab: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 7,
  },
  chatFabIcon: { width: 18, height: 18 },

  // Chat modal
  chatBackdrop: {
    flex: 1,
    backgroundColor: '#000a',
    justifyContent: 'flex-end',
  },
  chatSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  chatTitle: { fontFamily: Fonts.semiBold, fontSize: 16 },
  chatScroll: { flexGrow: 0, maxHeight: '70%', marginTop: 4, marginBottom: 8 },
  chatScrollContent: { paddingVertical: 4, paddingBottom: 16 },
  chatBubble: {
    maxWidth: '80%',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
  },
  chatBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#14a5a3',
    borderBottomRightRadius: 2,
  },
  chatBubbleAssistant: {
    alignSelf: 'flex-start',
    backgroundColor: '#1f2933',
    borderBottomLeftRadius: 2,
  },
  chatBubbleText: { fontSize: 13, lineHeight: 18 },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
  },
  chatInput: { flex: 1, maxHeight: 80, fontSize: 13 },
  chatSendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatSendText: { fontSize: 16, fontWeight: '700' },
});