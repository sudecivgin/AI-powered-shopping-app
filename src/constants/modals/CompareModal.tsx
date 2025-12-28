import React, { useMemo } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Fonts from "../../constants/Fonts";
import type { FavItem } from "../../storage/favorites";
import { useAppTheme } from "../../theme/ThemeContext";
import { useTranslation } from "react-i18next";

type CompareResponse = any;

// ===========================
//  LLM / TEXT HELPERS
// ===========================
function stripCodeFences(input?: string): string {
  if (!input) return "";
  return input.replace(/```[\s\S]*?```/g, "").trim();
}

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
    if (typeof parsed === "string") {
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

function pickComparisonText(r: CompareResponse | null): string | null {
  if (!r) return null;
  const anyComp: any = (r as any).comparison;

  if (typeof anyComp === "string" && anyComp.trim().length > 0) return stripCodeFences(anyComp);

  if (typeof (r as any).raw_text === "string") {
    const t = stripCodeFences((r as any).raw_text);
    return t.length ? t : null;
  }

  if (anyComp && typeof anyComp === "object" && typeof anyComp.summary === "string") {
    const t = stripCodeFences(anyComp.summary);
    return t.length ? t : null;
  }
  return null;
}

// ===========================
//  PRICE HELPERS
// ===========================
function mapCurrency(cur?: string) {
  if (!cur) return "TRY";
  const c = String(cur).toUpperCase();
  if (c.includes("TL") || c === "TRY") return "TRY";
  if (c.includes("USD") || c === "$") return "USD";
  if (c.includes("EUR") || c.includes("EURO") || c === "€") return "EUR";
  return "TRY";
}

function parsePriceLike(val: number | string): number | null {
  if (typeof val === "number" && isFinite(val)) return val;
  const s = String(val)
    .replace(/[^\d,.\-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  const n = Number(s);
  return isFinite(n) ? n : null;
}

function formatPrice(n?: number | string, currency?: string) {
  if (n === undefined || n === null) return "—";
  const num = parsePriceLike(n as any);
  if (num === null) return String(n);
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: mapCurrency(currency),
  }).format(num);
}

// ===========================
//  FEATURE EXTRACT
// ===========================
function extractFeaturesFromText(text?: string) {
  const t = String(text ?? "");

  const pick = (re: RegExp) => {
    const m = t.match(re);
    return m?.[1]?.trim();
  };

  const storage = pick(/(\d+)\s*GB/i);
  const ram = pick(/(\d+)\s*GB\s*RAM/i) || pick(/RAM[:\s]*(\d+)\s*GB/i);
  const battery = pick(/pil\s*(\d+)\s*mAh/i) || pick(/(\d+)\s*mAh/i);
  const screen = pick(/(\d+(\.\d+)?)\s*(inç|inch)/i);
  const cpu = pick(/(A\d+\s*Bionic|Snapdragon\s*\d+|Exynos\s*\d+|Intel\s*i\d|Ryzen\s*\d+)/i);

  const features: Record<string, string> = {};
  if (storage) features["Depolama"] = `${storage} GB`;
  if (ram) features["RAM"] = `${ram} GB`;
  if (battery) features["Pil"] = `${battery} mAh`;
  if (screen) features["Ekran"] = `${screen} inç`;
  if (cpu) features["İşlemci"] = cpu;

  if (Object.keys(features).length === 0 && t.trim()) {
    features["Açıklama"] = t.length > 80 ? t.slice(0, 80) + "…" : t;
  }

  return features;
}

function buildLocalComparisonText(items: FavItem[]): string | null {
  if (!items || items.length < 2) return null;
  const [a, b] = items;
  if (!a || !b) return null;

  const aPrice = parsePriceLike(a.price as any);
  const bPrice = parsePriceLike(b.price as any);
  if (aPrice == null || bPrice == null) return null;

  const aName = a.productName ?? "Ürün A";
  const bName = b.productName ?? "Ürün B";
  const aCur = mapCurrency(a.currency);

  const diff = Math.abs(aPrice - bPrice);
  const cheaperName = aPrice < bPrice ? aName : bName;

  return `• ${cheaperName}, diğer ürüne göre ${formatPrice(diff, aCur)} daha ekonomik görünüyor.\n• Ürün özelliklerini aşağıdan detaylıca inceleyebilirsiniz.`;
}

// ===========================
//  SUB-COMPONENTS
// ===========================
function FeatureList({
  f,
  textColor,
}: {
  f?: Record<string, string> | string[];
  textColor?: string;
}) {
  if (!f) return null;
  const list = Array.isArray(f) ? f : Object.entries(f).map(([k, v]) => `${k}: ${v}`);
  return (
    <View style={{ marginTop: 8 }}>
      {list.map((line, i) => (
        <Text
          key={`${String(line)}-${i}`}
          style={[cs.featureItem, { color: textColor ?? cs.featureItem.color }]}
        >
          • {String(line)}
        </Text>
      ))}
    </View>
  );
}

// ===========================
//  MAIN MODAL COMPONENT
// ===========================
type Props = {
  visible: boolean;
  items: FavItem[];
  result: CompareResponse | null;
  loading: boolean;
  onClose: () => void;
  jobStatus?: string;
};

export default function CompareModal({
  visible,
  items,
  result,
  loading,
  onClose,
  jobStatus,
}: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { t } = useTranslation();

  const payload = useMemo(() => {
    if (!result) return null;
    return (result as any)?.data ?? result;
  }, [result]);

  const norm = useMemo(() => normalizeLLMResult(payload), [payload]);

  const comparisonText = useMemo(() => {
    const localText = buildLocalComparisonText(items);
    const llmText = pickComparisonText(norm ?? payload);

    const llmLooksFake =
      !!llmText &&
      (llmText.toLowerCase().includes("ürün 1") ||
        llmText.toLowerCase().includes("ürün 2") ||
        llmText.length < 40);

    if (llmLooksFake) return localText || llmText || null;
    return llmText || localText || null;
  }, [items, norm, payload]);

  const comparisonObj = useMemo(() => {
    const c = (norm as any)?.comparison ?? (payload as any)?.comparison ?? null;
    return c && typeof c === "object" ? c : null;
  }, [norm, payload]);

  const getJobStatusMessage = () => {
    switch (jobStatus) {
      case "pending":
        return t("favorites.jobPending", "İşlem sıraya alındı...");
      case "running":
        return t("favorites.jobRunning", "AI ürünleri analiz ediyor...");
      case "failed":
        return t("favorites.jobFailed", "Analiz başarısız oldu.");
      default:
        return t("favorites.waitingForResponse", "Yanıt bekleniyor...");
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[cs.backdrop, { backgroundColor: "#0009" }]}>
        <View
          style={[
            cs.sheet,
            { backgroundColor: colors.card, paddingBottom: 12 + insets.bottom },
          ]}
        >
          <View style={cs.sheetHeader}>
            <Text style={[cs.sheetTitle, { color: colors.text }]}>
              {loading
                ? t("favorites.comparing", "Karşılaştırılıyor...")
                : t("favorites.modalTitle", { count: items.length })}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={[cs.close, { color: colors.primary }]}>
                {t("common.close", "Kapat")}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={cs.vScroll}
            contentContainerStyle={cs.vScrollContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={cs.cards}
              nestedScrollEnabled
              overScrollMode="never"
            >
              {items.map((item) => (
                <View
                  key={item.productUrl}
                  style={[
                    cs.card,
                    { backgroundColor: colors.background, borderColor: colors.card },
                  ]}
                >
                  {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} style={cs.img} />}
                  <Text numberOfLines={2} style={[cs.name, { color: colors.text }]}>
                    {String(item.productName ?? "")}
                  </Text>
                  <Text style={[cs.price, { color: colors.primary }]}>
                    {formatPrice(item.price as any, item.currency)}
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

            {loading && !result && (
              <View
                style={[
                  cs.jobBox,
                  { backgroundColor: colors.background, borderColor: colors.primary + "30" },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[cs.jobTitle, { color: colors.text }]}>
                    {getJobStatusMessage()}
                  </Text>
                  {jobStatus === "running" && (
                    <View style={cs.progressBg}>
                      <View
                        style={[
                          cs.progressFill,
                          { backgroundColor: colors.primary, width: "60%" },
                        ]}
                      />
                    </View>
                  )}
                </View>
              </View>
            )}

            {payload && (
              <View style={{ gap: 8 }}>
                <Text style={[cs.blockTitle, { color: colors.text, marginBottom: 4 }]}>
                  {t("favorites.aiHighlights", "AI Öne Çıkanlar")}
                </Text>

                {items.map((item, i) => {
                  const p =
                    (norm as any)?.products?.[i] ??
                    (payload as any)?.products?.[i] ??
                    null;

                  const name = String(p?.name ?? item.productName ?? `Ürün ${i + 1}`).trim();
                  const platform = String(p?.platform ?? item.platformName ?? "").trim();

                  const priceText = p?.price
                    ? String(p.price)
                    : String((item as any)?.price ?? "");

                  const desc =
                    (typeof p?.description === "string" && p.description.trim().length > 0
                      ? p.description
                      : (item as any)?.productDescription || "")?.toString().trim();

                  const shortDesc = desc.length > 240 ? desc.slice(0, 240) + "…" : desc;

                  const extracted = extractFeaturesFromText(desc);
                  const features =
                    p?.features && typeof p.features === "object" ? p.features : extracted;

                  return (
                    <View
                      key={item.productUrl}
                      style={[
                        cs.aiCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.card,
                          marginBottom: 8,
                        },
                      ]}
                    >
                      <Text style={[cs.aiName, { color: colors.text }]}>{name}</Text>

                      {!!platform && (
                        <Text style={[cs.aiMeta, { color: colors.text + "AA" }]}>
                          Platform: {platform}
                        </Text>
                      )}

                      {!!priceText && (
                        <Text style={[cs.aiMeta, { color: colors.primary }]}>
                          Fiyat: {priceText}
                        </Text>
                      )}

                      {!!shortDesc && (
                        <Text style={[cs.aiSummary, { color: colors.text }]}>
                          {shortDesc}
                        </Text>
                      )}

                      <FeatureList f={features} textColor={colors.text + "99"} />
                    </View>
                  );
                })}
              </View>
            )}

            {(comparisonText || comparisonObj) && (
              <View style={{ marginTop: 12, gap: 10 }}>
                <Text style={[cs.blockTitle, { color: colors.text }]}>
                  {t("favorites.comparisonSummary", "Karşılaştırma Özeti")}
                </Text>

                {!!comparisonText && (
                  <View style={[cs.aiCard, { backgroundColor: colors.background, borderColor: colors.card }]}>
                    <Text style={{ color: colors.text, fontSize: 13, lineHeight: 18 }}>
                      {comparisonText}
                    </Text>
                  </View>
                )}

                {!!comparisonObj?.best_price && (
                  <View style={[cs.aiCard, { backgroundColor: colors.background, borderColor: colors.card }]}>
                    <Text style={[cs.compTitle, { color: colors.text }]}>En Uygun Fiyat</Text>
                    <Text style={{ color: colors.text, fontSize: 13 }}>
                      {String(comparisonObj.best_price)}
                    </Text>
                  </View>
                )}

                {!!comparisonObj?.best_overall && (
                  <View style={[cs.aiCard, { backgroundColor: colors.background, borderColor: colors.card }]}>
                    <Text style={[cs.compTitle, { color: colors.text }]}>En İyi Genel Seçim</Text>
                    <Text style={{ color: colors.text, fontSize: 13 }}>
                      {String(comparisonObj.best_overall)}
                    </Text>
                  </View>
                )}

                {Array.isArray(comparisonObj?.advantages) && comparisonObj.advantages.length > 0 && (
                  <View style={[cs.aiCard, { backgroundColor: colors.background, borderColor: colors.card }]}>
                    <Text style={[cs.compTitle, { color: colors.text }]}>Avantajlar</Text>
                    <FeatureList f={comparisonObj.advantages} textColor={colors.text + "CC"} />
                  </View>
                )}

                {Array.isArray(comparisonObj?.disadvantages) && comparisonObj.disadvantages.length > 0 && (
                  <View style={[cs.aiCard, { backgroundColor: colors.background, borderColor: colors.card }]}>
                    <Text style={[cs.compTitle, { color: colors.text }]}>Dezavantajlar</Text>
                    <FeatureList f={comparisonObj.disadvantages} textColor={colors.text + "CC"} />
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const cs = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, height: "92%" },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sheetTitle: { fontFamily: Fonts.semiBold, fontSize: 18 },
  close: { fontFamily: Fonts.semiBold, fontSize: 14 },

  vScroll: { flex: 1 },
  vScrollContent: { paddingBottom: 40 },

  cards: { gap: 12, paddingVertical: 6 },
  card: { width: 150, borderWidth: 4, borderRadius: 12, padding: 10, height: 200 },
  img: { width: "100%", height: 90, borderRadius: 8, backgroundColor: "#1e2430" },
  name: { fontFamily: Fonts.semiBold, fontSize: 13 },
  price: { fontFamily: Fonts.semiBold, fontSize: 14, marginBottom: 2 },
  platform: { fontFamily: Fonts.semiBold, fontSize: 12 },

  hr: { height: 1, marginVertical: 12, opacity: 0.6 },

  blockTitle: { fontFamily: Fonts.semiBold, fontSize: 14, marginBottom: 4 },

  aiCard: { padding: 12, borderRadius: 12, borderWidth: 1 },
  aiName: { fontFamily: Fonts.semiBold, fontSize: 15 },
  aiMeta: { marginTop: 2, fontSize: 12, fontFamily: Fonts.semiBold },
  aiSummary: { marginTop: 6, marginBottom: 2, fontSize: 13, lineHeight: 18 },

  compTitle: { fontFamily: Fonts.semiBold, fontSize: 13, marginBottom: 6 },

  featureItem: { color: "#9aa0a6", marginBottom: 2, fontSize: 12 },

  jobBox: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  jobTitle: { fontSize: 13, fontFamily: Fonts.semiBold },
  progressBg: { height: 4, backgroundColor: "#333", borderRadius: 2, marginTop: 8, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
});
