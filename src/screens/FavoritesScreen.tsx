import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../lib/api";
import ProductCard from "../components/ProductCard";
import Fonts from "../constants/Fonts";
import type { BackendProduct } from "../types/product";
import { getFavorites, type FavItem } from "../storage/favorites";
import {
  compareProducts,
  getLlmMode,
  type LocalLlmProductPayload,
  type CompareResponse,
} from "../services/llm";
import { useAppTheme } from "../theme/ThemeContext";
import { useTranslation } from "react-i18next";

import { useJobPolling } from "../hooks/useJobPolling";
import { useJobStore } from "../stores/jobStore";
import { startLocalLLMCompare } from "../services/jobQueue";

import CompareModal from "../constants/modals/CompareModal";

const chatIcon = require("../assets/chatIcon.png");

// ===========================
//  CHAT MODAL
// ===========================
type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

function ChatModal({
  visible,
  onClose,
  sessionId,
}: {
  visible: boolean;
  onClose: () => void;
  sessionId: string | null;
}) {
  const [sending, setSending] = useState(false);
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (!visible) {
      setMessages([]);
      setInput("");
      setSending(false);
    }
  }, [visible]);

  useEffect(() => {
    if (visible) scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, visible]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now().toString(), role: "user", text: trimmed },
    ]);
    setInput("");

    if (!sessionId) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-no-session`,
          role: "assistant",
          text: "Sohbet oturumu başlatılamadı. Karşılaştırma sonrası tekrar deneyin.",
        },
      ]);
      return;
    }

    try {
      setSending(true);

      const resp = await api.post(
        "/api/ProductCompare/chat",
        { sessionId, message: trimmed },
        { headers: { "Content-Type": "application/json", Accept: "application/json" } }
      );

      const assistantText =
        resp.data?.data ??
        resp.data?.response ??
        resp.data?.message ??
        "AI yanıtı alınamadı.";

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-ai`, role: "assistant", text: String(assistantText) },
      ]);
    } catch (err: any) {
      const data = err?.response?.data;

      const errorMessage =
        data?.message ??
        data?.error ??
        data?.errorMessage ??
        (typeof data === "string" ? data : null) ??
        err?.message ??
        "Hata oluştu.";

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-error`, role: "assistant", text: String(errorMessage) },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} transparent>
      <View style={ccs.chatBackdrop}>
        <View style={[ccs.chatSheet, { backgroundColor: colors.card }]}>
          <View style={ccs.chatHeader}>
            <Text style={[ccs.chatTitle, { color: colors.text }]}>
              {t("favorites.aiChatTitle", "LLM Chat")}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={[ccs.close, { color: colors.primary }]}>
                {t("common.close", "Close")}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollRef}
            style={ccs.chatScroll}
            contentContainerStyle={ccs.chatScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((m) => (
              <View
                key={m.id}
                style={[
                  ccs.chatBubble,
                  m.role === "user" ? ccs.chatBubbleUser : ccs.chatBubbleAssistant,
                ]}
              >
                <Text
                  style={[
                    ccs.chatBubbleText,
                    { color: m.role === "user" ? colors.background : colors.text },
                  ]}
                >
                  {m.text}
                </Text>
              </View>
            ))}

            {sending && (
              <View
                style={[
                  ccs.chatBubble,
                  ccs.chatBubbleAssistant,
                  { flexDirection: "row", gap: 6, alignItems: "center" },
                ]}
              >
                <ActivityIndicator size="small" color={colors.text} />
                <Text style={[ccs.chatBubbleText, { color: colors.text }]}>
                  {t("favorites.waitingForResponse", "Yanıt bekleniyor...")}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={[ccs.chatInputRow, { borderColor: colors.card }]}>
            <TextInput
              style={[ccs.chatInput, { color: colors.text }]}
              placeholder={t("favorites.aiChatPlaceholder", "Mesaj yaz...")}
              placeholderTextColor="#6b7280"
              value={input}
              onChangeText={setInput}
              multiline
            />
            <TouchableOpacity
              style={[
                ccs.chatSendButton,
                { backgroundColor: colors.primary, opacity: input.trim() && !sending ? 1 : 0.5 },
              ]}
              disabled={!input.trim() || sending}
              onPress={handleSend}
            >
              <Text style={[ccs.chatSendText, { color: colors.background }]}>
                {sending ? "…" : "➤"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ===========================
//  MAIN FAVORITES SCREEN
// ===========================
export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavItem[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { colors } = useAppTheme();
  const { t } = useTranslation();

  const jobId = useJobStore((s) => s.jobId);
  const jobStatus = useJobStore((s) => s.status);
  const jobResult = useJobStore((s) => s.result);
  const setJob = useJobStore((s) => s.setJob);
  const resetJob = useJobStore((s) => s.reset);

  const sessionId = useJobStore((s) => s.sessionId);

  useJobPolling({ intervalMs: 4000, stopWhenCompleted: true });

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
    }, [load])
  );

  const toggleSelect = (item: FavItem) => {
    setSelected((prev) => {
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
    () => favorites.filter((p) => selected.has(p.productUrl)),
    [favorites, selected]
  );

  const queueLoading = jobStatus === "pending" || jobStatus === "running";

  const uiResult = useMemo(() => {
    if (jobStatus === "completed" && jobResult?.result) {
      return {
        sessionId: jobResult.sessionId ?? null,
        data: jobResult.result,
      };
    }
    return result;
  }, [jobStatus, jobResult, result]);

  const onCompare = async () => {
    if (!canCompare || submitting) return;

    setSubmitting(true);
    setResult(null);

    resetJob();

    const mode = getLlmMode();
    setShowCompare(true);

    try {
      if (mode === "local") {
        const localProducts: LocalLlmProductPayload[] = chosen.map((p) => {
          const safeName =
            (p as any).productName ||
            (p as any).name ||
            (p as any).title ||
            (p as any).productTitle ||
            (p as any).product?.name ||
            "Ürün";

          const safeDesc =
            (p as any).productDescription ||
            (p as any).description ||
            (p as any).shortDescription ||
            `${safeName} - ${(p as any).platformName ?? "unknown"}`;

          return {
            name: String(safeName),
            price: String((p as any).price ?? ""),
            description: String(safeDesc),
            platform: String((p as any).platformName ?? "unknown"),
          };
        });

        const started = await startLocalLLMCompare({ products: localProducts } as any);

        if (!started?.jobId) throw new Error("Job başlatılamadı: jobId gelmedi.");

        setJob(started.jobId, started.status ?? "pending");
        return;
      }

      const urls = chosen.map((f) => f.productUrl);
      const resp = await compareProducts(urls);
      setResult(resp);
    } catch (e: any) {
      setShowCompare(false);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        e?.message ||
        t("favorites.compareError", "Karşılaştırma hatası");

      Alert.alert(t("common.error", "Hata"), String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const canChat = !!sessionId;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <FlatList
        data={favorites}
        keyExtractor={(item) => item.productUrl}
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
                  ? t("favorites.selectedCount", { count: selected.size })
                  : t("favorites.title", "Favoriler")}
              </Text>

              {selectionMode && (
                <TouchableOpacity
                  onPress={() => setSelected(new Set())}
                  style={[s.cancelBtn, { backgroundColor: colors.card }]}
                >
                  <Text style={[s.cancelText, { color: colors.primary }]}>
                    {t("common.cancel", "Cancel")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {empty && (
              <Text style={[s.muted, { color: colors.text }]}>
                {t("favorites.emptyText", "Favoriler boş")}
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
            {submitting ? t("favorites.comparing", "Karşılaştırılıyor") : t("favorites.compare", "Compare")}
          </Text>
          <Text style={[s.fabCount, { backgroundColor: colors.background, color: colors.text }]}>
            {selected.size}
          </Text>
        </TouchableOpacity>
      )}

      <CompareModal
        key={`${jobId ?? "nojob"}-${jobStatus}`}
        visible={showCompare}
        items={chosen}
        result={uiResult as any}
        loading={submitting || queueLoading}
        jobStatus={jobStatus}
        onClose={() => {
          setShowCompare(false);
      
        }}
      />

      <ChatModal visible={showChat} onClose={() => setShowChat(false)} sessionId={sessionId} />

      {!showCompare && (
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            s.chatFabFixed,
            { backgroundColor: colors.primary, opacity: canChat ? 1 : 0.4 },
          ]}
          onPress={() => {
            if (!canChat) {
              Alert.alert("LLM Chat", "Chat için önce karşılaştırma yapmalısın.");
              return;
            }
            setShowChat(true);
          }}
        >
          <Image
            source={chatIcon}
            style={{ width: 22, height: 22, tintColor: colors.background }}
            resizeMode="contain"
          />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

// ===========================
//  STYLES
// ===========================
const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 8, marginBottom: 8 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    position: "relative",
  },
  title: { fontSize: 22, fontFamily: Fonts.semiBold, textAlign: "center" },
  cancelBtn: {
    position: "absolute",
    right: 0,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  cancelText: { fontSize: 14, fontFamily: Fonts.semiBold },
  list: { paddingBottom: 96, paddingHorizontal: 16 },
  muted: { textAlign: "center", fontFamily: Fonts.semiBold, marginBottom: 8 },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    elevation: 6,
  },
  fabDisabled: { opacity: 0.4 },
  fabText: { fontWeight: "800" },
  fabCount: { fontWeight: "900", paddingHorizontal: 8, borderRadius: 10, overflow: "hidden" },

  chatFabFixed: {
    position: "absolute",
    left: 16,
    bottom: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});

const ccs = StyleSheet.create({
  chatBackdrop: { flex: 1, backgroundColor: "#000a", justifyContent: "flex-end" },
  chatSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    maxHeight: "90%",
  },
  chatHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  chatTitle: { fontFamily: Fonts.semiBold, fontSize: 16 },
  chatScroll: { flexGrow: 0, maxHeight: "70%", marginTop: 4, marginBottom: 8 },
  chatScrollContent: { paddingVertical: 4, paddingBottom: 16 },
  chatBubble: { maxWidth: "80%", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, marginBottom: 8 },
  chatBubbleUser: { alignSelf: "flex-end", backgroundColor: "#14a5a3", borderBottomRightRadius: 2 },
  chatBubbleAssistant: { alignSelf: "flex-start", backgroundColor: "#1f2933", borderBottomLeftRadius: 2 },
  chatBubbleText: { fontSize: 13, lineHeight: 18 },
  chatInputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
  },
  chatInput: { flex: 1, maxHeight: 80, fontSize: 13 },
  chatSendButton: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  chatSendText: { fontSize: 16, fontWeight: "700" },
  close: { fontFamily: Fonts.semiBold, fontSize: 14 },
});
