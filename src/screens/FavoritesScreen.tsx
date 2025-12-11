import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';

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

// 🔹 Chat ikonu
const chatIcon = require('../assets/chatIcon.png');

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

    let success = false;

    try {
      setSubmitting(true);
      setResult(null);

      const chosenItems = favorites.filter(f => selected.has(f.productUrl));
      const urls = chosenItems.map(f => f.productUrl);

      const mode = getLlmMode();
      let resp: CompareResponse;

      if (mode === 'local') {
        const localProducts: LocalLlmProductPayload[] = chosenItems.map(p => ({
          name: p.productName ?? 'Unnamed product',
          price: String(p.price ?? ''),
          description: String(
            (p as any).productDescription ??
              `${p.productName ?? 'Ürün'} - ${p.platformName ?? ''} - ${
                p.productUrl
              }`,
          ),
          platform: p.platformName ?? 'unknown',
        }));

        resp = await compareProductsLocal(localProducts);
      } else {
        // Cloud LLM – URL listesiyle
        resp = await compareProducts(urls);
      }

      setResult(resp);
      success = true;
    } catch (e: any) {
      Alert.alert(
        t('common.error'),
        e?.message ?? t('favorites.compareError'),
      );
    } finally {
      setSubmitting(false);
      // 🔹 Yükleme bitti, sonuç başarılıysa şimdi modalı aç
      if (success) {
        setShowCompare(true);
      }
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
              {
                backgroundColor: colors.background,
                color: colors.text,
              },
            ]}
          >
            {selected.size}
          </Text>
        </TouchableOpacity>
      )}

      {/* 🔹 ANA EKRAN ÜSTÜ YÜKLENİYOR OVERLAY */}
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

      <CompareModal
        visible={showCompare}
        items={chosen}
        result={result}
        loading={false} // Compare bittiğinde modal açıldığı için burada loading kullanmıyoruz
        onClose={() => setShowCompare(false)}
      />
    </SafeAreaView>
  );
}

/* ===========================
 *  LLM / TEXT HELPERS
 * =========================== */

function extractJsonCandidate(text: string): string {
  const fence = /```json([\s\S]*?)```/i.exec(text);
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

function normalizeLLMResult(
  result: CompareResponse | null,
): CompareResponse | null {
  if (!result) return null;

  // Eski davranışı koru: products / comparison varsa direkt kullan
  if (result.products || result.comparison) return result;

  const parsed = safeParseLLM(result.raw_text);
  if (!parsed) return result;

  const root: any = (parsed as any).response ?? parsed;

  const products = Array.isArray(root.products) ? root.products : undefined;
  const comparison = root.comparison ?? undefined;

  if (products || comparison) {
    return {
      products,
      comparison,
      raw_text: undefined,
    };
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

  if (typeof r.raw_text === 'string') {
    const t = stripCodeFences(r.raw_text);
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

/* ===========================
 *  LOCAL FALLBACK TEXT
 * =========================== */

function buildLocalComparisonText(items: FavItem[]): string | null {
  if (!items || items.length !== 2) return null;

  const [a, b] = items;
  const aPrice = parsePriceLike(a.price as any);
  const bPrice = parsePriceLike(b.price as any);
  const aCur = mapCurrency(a.currency);
  const bCur = mapCurrency(b.currency);

  if (aPrice == null || bPrice == null) {
    return `${a.productName} ve ${b.productName} için fiyat bilgisi eksik olduğu için net bir kıyas yapılamıyor.`;
  }

  if (aCur !== bCur) {
    return `${a.productName} (${formatPrice(
      aPrice,
      aCur,
    )}) ve ${b.productName} (${formatPrice(
      bPrice,
      bCur,
    )}) farklı para biriminde listelenmiş. Doğrudan kıyas yapmak doğru olmayabilir.`;
  }

  const cheaperIsA = aPrice < bPrice;
  const diff = Math.abs(aPrice - bPrice);
  const pct = (diff / Math.min(aPrice, bPrice)) * 100;

  const cheaperName = cheaperIsA ? a.productName : b.productName;
  const expensiveName = cheaperIsA ? b.productName : a.productName;
  const cheaperPrice = cheaperIsA ? aPrice : bPrice;

  const lines: string[] = [
    `• ${cheaperName} ${formatPrice(
      cheaperPrice,
      aCur,
    )} ile ${expensiveName}’dan daha ucuz.`,
    `• Fiyat farkı: ${formatPrice(diff, aCur)} (~%${pct.toFixed(1)}).`,
    `• Platformlar: ${a.platformName || '—'} vs ${b.platformName || '—'}.`,
  ];

  lines.push(
    `• Ürün bağlantıları:`,
    `   - ${a.productName}: ${a.productUrl}`,
    `   - ${b.productName}: ${b.productUrl}`,
  );

  return lines.join('\n');
}

/* ===========================
 *  PRICE / CURRENCY HELPERS
 * =========================== */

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

/* ===========================
 *  SMALL COMPONENTS
 * =========================== */

function FeatureList({ f }: { f?: Record<string, string> | string[] }) {
  if (!f) return null;
  const list = Array.isArray(f)
    ? f
    : Object.entries(f).map(([k, v]) => `${k}: ${v}`);
  return (
    <View style={{ marginTop: 8 }}>
      {list.map((t, i) => (
        <Text key={i} style={cs.featureItem}>
          • {t}
        </Text>
      ))}
    </View>
  );
}

/* ===========================
 *  CHAT MODAL
 * =========================== */

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

function ChatModal({
  visible,
  onClose,
  summaryText,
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
    if (visible) {
      setMessages(prev => {
        if (prev.length > 0) return prev;
        if (!summaryText) return prev;
        return [
          {
            id: 'summary',
            role: 'assistant',
            text: summaryText,
          },
        ];
      });
    } else {
      setMessages([]);
      setInput('');
      setSending(false);
    }
  }, [visible, summaryText]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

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

    // sessionId yoksa bilgilendir
    if (!sessionId) {
      const fallback: ChatMessage = {
        id: `${Date.now().toString()}-no-session`,
        role: 'assistant',
        text:
          'Şu an sohbet oturumu için sessionId alınamadı. ' +
          'Karşılaştırma endpointi sessionId döndüğünde bu alan tam çalışacak.',
      };
      setMessages(prev => [...prev, fallback]);
      return;
    }

    try {
      setSending(true);

      const resp = await api.post('/api/ProductCompare/chat', {
        sessionId,
        message: trimmed,
      });

      const data = resp.data;
      const assistantText =
        data?.answer ??
        data?.message ??
        (typeof data === 'string' ? data : JSON.stringify(data));

      const assistantMessage: ChatMessage = {
        id: `${Date.now().toString()}-ai`,
        role: 'assistant',
        text: assistantText,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: any) {
      const errMsg =
        error?.response?.data?.message ??
        error?.message ??
        'Sohbet isteği gönderilirken bir hata oluştu.';

      const assistantMessage: ChatMessage = {
        id: `${Date.now().toString()}-error`,
        role: 'assistant',
        text: errMsg,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={cs.chatBackdrop}>
        <View
          style={[
            cs.chatSheet,
            { backgroundColor: colors.card },
          ]}
        >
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
          >
            {messages.map(m => (
              <View
                key={m.id}
                style={[
                  cs.chatBubble,
                  m.role === 'user'
                    ? cs.chatBubbleUser
                    : cs.chatBubbleAssistant,
                ]}
              >
                <Text
                  style={[
                    cs.chatBubbleText,
                    {
                      color:
                        m.role === 'user'
                          ? colors.background
                          : colors.text,
                    },
                  ]}
                >
                  {m.text}
                </Text>
              </View>
            ))}
          </ScrollView>

          <View
            style={[
              cs.chatInputRow,
              { borderColor: colors.card },
            ]}
          >
            <TextInput
              style={[
                cs.chatInput,
                { color: colors.text },
              ]}
              placeholder={t(
                'favorites.aiChatPlaceholder',
                'Sorunu buraya yaz...',
              )}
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
              <Text
                style={[
                  cs.chatSendText,
                  { color: colors.background },
                ]}
              >
                {sending ? '…' : '➤'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ===========================
 *  COMPARE MODAL
 * =========================== */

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
  const norm = normalizeLLMResult(result);
  const sessionId =
    (norm as any)?.sessionId ??
    (result as any)?.sessionId ??
    null;

  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const [showChat, setShowChat] = useState(false);

  const comparisonText = useMemo(() => {
    const localText = buildLocalComparisonText(items);
    const llmBase = norm ?? result;
    const llmText = pickComparisonText(llmBase);
    return llmText || localText || null;
  }, [items, norm, result]);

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
              { backgroundColor: colors.card },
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
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
              overScrollMode="always"
            >
              {/* Seçili ürün kartları */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={cs.cards}
                nestedScrollEnabled
                overScrollMode="always"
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
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={cs.img}
                      />
                    )}
                    <Text
                      numberOfLines={2}
                      style={[cs.name, { color: colors.text }]}
                    >
                      {item.productName}
                    </Text>
                    <Text
                      style={[
                        cs.price,
                        { color: colors.primary },
                      ]}
                    >
                      {formatPrice(item.price, item.currency)}
                    </Text>
                    {!!item.platformName && (
                      <Text
                        style={[
                          cs.platform,
                          { color: colors.text },
                        ]}
                      >
                        {item.platformName}
                      </Text>
                    )}
                  </View>
                ))}
              </ScrollView>

              <View
                style={[
                  cs.hr,
                  { backgroundColor: colors.card },
                ]}
              />

              {/* AI highlights + LLM özeti (eski davranışı koruyoruz) */}
              {norm && (
                <View style={{ gap: 12 }}>
                  {Array.isArray(norm.products) &&
                    norm.products.length > 0 && (
                      <View style={{ gap: 12 }}>
                        <Text
                          style={[
                            cs.blockTitle,
                            { color: colors.text },
                          ]}
                        >
                          {t('favorites.aiHighlights')}
                        </Text>
                        {norm.products.map((p: any, i: number) => (
                          <View
                            key={i}
                            style={[
                              cs.aiCard,
                              {
                                backgroundColor: colors.background,
                                borderColor: colors.card,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                cs.aiName,
                                { color: colors.text },
                              ]}
                            >
                              {p.name ?? `Product ${i + 1}`}
                            </Text>
                            {!!p.price && (
                              <Text
                                style={[
                                  cs.aiLine,
                                  { color: colors.text },
                                ]}
                              >
                                Price:{' '}
                                <Text
                                  style={[
                                    cs.aiValue,
                                    { color: colors.primary },
                                  ]}
                                >
                                  {formatPrice(
                                    p.price,
                                    p.currency,
                                  )}
                                </Text>
                              </Text>
                            )}
                            {!!p.rating && (
                              <Text
                                style={[
                                  cs.aiLine,
                                  { color: colors.text },
                                ]}
                              >
                                Rating:{' '}
                                <Text
                                  style={[
                                    cs.aiValue,
                                    { color: colors.primary },
                                  ]}
                                >
                                  {p.rating}
                                </Text>
                              </Text>
                            )}
                            {!!p.summary && (
                              <Text
                                style={[
                                  cs.aiSummary,
                                  { color: colors.text },
                                ]}
                              >
                                {p.summary}
                              </Text>
                            )}
                            <FeatureList f={p.features} />
                          </View>
                        ))}
                      </View>
                    )}
                </View>
              )}

              {/* LLM Karşılaştırma Özeti (sadece text) */}
              {comparisonText &&
                (() => {
                  const lines = comparisonText
                    .split('\n')
                    .filter(l => l.trim().length > 0);

                  return (
                    <View
                      style={[
                        cs.aiCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.card,
                          marginTop: 12,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          cs.blockTitle,
                          {
                            color: colors.text,
                            marginBottom: 4,
                          },
                        ]}
                      >
                        {t(
                          'favorites.aiComparisonTitle',
                          'LLM Karşılaştırma Özeti',
                        )}
                      </Text>

                      {lines.map((line, idx) => (
                        <Text
                          key={idx}
                          style={[
                            cs.aiSummary,
                            { color: colors.text },
                          ]}
                        >
                          {line}
                        </Text>
                      ))}
                    </View>
                  );
                })()}
            </ScrollView>

            {/* 🔹 MODALIN ALTINDA ORTA CHAT BUTONU */}
            <TouchableOpacity
              style={[
                cs.chatButton,
                { backgroundColor: colors.primary },
              ]}
              onPress={() => setShowChat(true)}
              activeOpacity={0.8}
            >
              <Image
                source={chatIcon}
                style={[
                  cs.chatButtonIcon,
                  { tintColor: colors.background },
                ]}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        summaryText={comparisonText}
        sessionId={sessionId}
      />
    </>
  );
}

/* ===========================
 *  STYLES
 * =========================== */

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
  cancelText: {
    fontSize: 14,
    fontFamily: Fonts.semiBold,
  },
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

  // 🔹 Ana ekran overlay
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
  loadingText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
});

const cs = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#0009',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#0f141d',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    color: '#fff',
    fontFamily: Fonts.semiBold,
    fontSize: 18,
  },
  close: {
    color: '#14a5a3',
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  vScroll: { maxHeight: '85%' },
  vScrollContent: { paddingBottom: 16 },
  cards: { gap: 12, paddingVertical: 6 },
  card: {
    width: 170,
    backgroundColor: '#151a23',
    borderWidth: 4,
    borderColor: '#232a35',
    borderRadius: 12,
    padding: 10,
  },
  img: {
    width: '100%',
    height: 90,
    borderRadius: 8,
    backgroundColor: '#1e2430',
    marginBottom: 8,
  },
  name: {
    color: '#e8eaed',
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    marginBottom: 6,
  },
  price: {
    color: '#fff',
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    marginBottom: 2,
  },
  platform: {
    color: '#8aa4ff',
    fontFamily: Fonts.semiBold,
    fontSize: 12,
  },
  hr: {
    height: 1,
    backgroundColor: '#1d2531',
    marginVertical: 12,
    opacity: 0.6,
  },
  blockTitle: {
    color: '#e8eaed',
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    marginBottom: 6,
  },
  aiCard: {
    padding: 12,
    backgroundColor: '#151a23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#232a35',
  },
  aiName: {
    color: '#fff',
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    marginBottom: 6,
  },
  aiLine: { color: '#cbd5e1', marginBottom: 4 },
  aiValue: { color: '#d1d5db' },
  aiSummary: {
    color: '#cbd5e1',
    marginTop: 4,
    marginBottom: 2,
  },
  featureItem: { color: '#9aa0a6', marginBottom: 2 },

  // 🔹 Chat butonu (modal altında, ortada)
  chatButton: {
    marginTop: 12,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatButtonIcon: {
    width: 18,
    height: 18,
  },
  chatButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },

  // 🔹 Chat modal stilleri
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
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  chatTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
  },
  chatScroll: {
    flexGrow: 0,
    maxHeight: '70%',
    marginTop: 4,
    marginBottom: 8,
  },
  chatScrollContent: {
    paddingVertical: 4,
    paddingBottom: 16,
  },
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
  chatBubbleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
  },
  chatInput: {
    flex: 1,
    maxHeight: 80,
    fontSize: 13,
  },
  chatSendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatSendText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
