import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PermissionsAndroid } from 'react-native';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import AudioRecord from "react-native-audio-record";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../lib/api";
import ProductCard from "../components/ProductCard";
import Fonts from "../constants/Fonts";
import type { BackendProduct } from "../types/product";
import { getFavorites, categorizeFavorites } from "../services/favoriteService";
import Icon from "react-native-vector-icons/Ionicons";
import { getLlmMode, type CompareResponse } from "../services/llm";
import { useAppTheme } from "../theme/ThemeContext";
import { useTranslation } from "react-i18next";
import { useJobPolling } from "../hooks/useJobPolling";
import { useJobStore } from "../stores/jobStore";
import { startLocalLLMCompare, startCloudLLMCompare } from "../services/jobQueue";
import CompareModal from "../constants/modals/CompareModal";
import { useLanguage } from '../context/LanguageContext';

async function requestMicPermission() {
  const granted = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
  );

  return granted === PermissionsAndroid.RESULTS.GRANTED;
}
// ===========================
//  AudioRecord — GLOBAL INIT
//  Modül seviyesinde bir kez init et, re-render'dan etkilenme
// ===

// ===========================
//  CHAT MODAL
// ===========================
type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type ChatModalProps = {
  visible: boolean;
  onClose: () => void;
  sessionId: string | null;
};

function ChatModal({ visible, onClose, sessionId }: ChatModalProps) {
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState(sessionId);
  const scrollRef = useRef<ScrollView>(null);
  const { colors } = useAppTheme();
  const { t } = useTranslation();
    const { language } = useLanguage(); 

  // Modal ilk açıldığında init garantile

  // Modal kapanınca sıfırla
  useEffect(() => {
    if (!visible) {
      setMessages([]);
      setInput("");
      setSending(false);
      setIsListening(false);
      setCurrentSessionId(sessionId);
    }
  }, [visible]);

  // Yeni mesajda en alta kaydır
  useEffect(() => {
    if (visible) scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  // ─── 🔊 SES ÇALMA ────────────────────────────────────────
  // TODO: expo-av veya react-native-track-player entegre edilince doldur
  const playAudio = (base64: string) => {
    console.log("TTS audio ready, length:", base64.length);
  };

  // ─── 🎤 KAYIT ────────────────────────────────────────────
  const startRecording = async () => {
  try {
    const hasPermission = await requestMicPermission();

    if (!hasPermission) {
      console.log("❌ Mikrofon izni yok");
      return;
    }

    // 🔥 HER SEFERİNDE INIT
    AudioRecord.init({
      sampleRate: 16000,
      channels: 1,
      bitsPerSample: 16,
      wavFile: "voice_chat.wav",
    });

    setIsListening(true);
    AudioRecord.start();

    console.log("🎤 Recording started");
  } catch (e) {
    console.log("START RECORD ERROR:", e);
    setIsListening(false);
  }
};

  const stopRecording = async () => {
    try {
      const audioPath: string = await AudioRecord.stop();
      setIsListening(false);
      console.log("🎤 Recording stopped, path:", audioPath);
      await handleVoiceFlow(audioPath);
    } catch (e) {
      console.log("STOP RECORD ERROR:", e);
      setIsListening(false);
    }
  };

  // ─── 🔥 VOICE FLOW ───────────────────────────────────────
  // WAV path → POST /api/VoiceChat/transcribe (multipart)  → text
  //          → POST /api/VoiceChat/chat        (json)       → jobId + sessionId
  //          → GET  /api/VoiceChat/chat/{jobId} (polling)   → reply
  //          → POST /api/VoiceChat/synthesize  (json)       → base64 mp3
  const handleVoiceFlow = async (audioPath: string) => {
    try {
      setSending(true);

      // 1️⃣ STT
      const formData = new FormData();
      formData.append("audio", {
        uri: Platform.OS === "android" ? `file://${audioPath}` : audioPath,
        type: "audio/wav",
        name: "voice_chat.wav",
      } as any);
formData.append("language", language);

      const sttRes = await api.post("/api/VoiceChat/transcribe", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const text: string = sttRes.data?.text ?? "";
      if (!text) {
        console.log("STT: ses tanınamadı");
        return;
      }

      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString(), role: "user", text },
      ]);

      // 2️⃣ Chat
      const chatRes = await api.post("/api/VoiceChat/chat", {
        text,
        sessionId: currentSessionId,
        mode: getLlmMode(),
        language,
      });

      const { jobId, sessionId: newSessionId } = chatRes.data;
      if (newSessionId) setCurrentSessionId(newSessionId);

      // 3️⃣ Polling
      let result: any;
      while (true) {
        const pollRes = await api.get(`/api/VoiceChat/chat/${jobId}`);
        result = pollRes.data;
        if (result.status === "completed") break;
        await new Promise((r) => setTimeout(r, 2000));
      }

      const reply: string = result.data?.reply ?? "Yanıt alınamadı";

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-ai`, role: "assistant", text: reply },
      ]);

      // 4️⃣ TTS
      const ttsRes = await api.post("/api/VoiceChat/synthesize", { text: reply });
      const audioBase64: string = ttsRes.data?.audioBase64 ?? "";
      if (audioBase64) playAudio(audioBase64);

    } catch (e) {
      console.log("VOICE FLOW ERROR:", e);
    } finally {
      setSending(false);
    }
  };

  // ─── ✏️ TEXT CHAT ─────────────────────────────────────────
  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-user`, role: "user", text: trimmed },
    ]);

    try {
      setSending(true);

      const mode = getLlmMode();
      const endpoint =
        mode === "cloud"
          ? "/api/ProductCompare/chat-cloud"
          : "/api/ProductCompare/chat-local";

      const res = await api.post(endpoint, {
        sessionId: currentSessionId,
        message: trimmed,
          language,  
      });
console.log('📤 İstek atıldı, language:', language); // ✅ ekle

      const jobId = res.data?.jobId;

      let result: any;
      while (true) {
        result = await api.get(`/api/ProductCompare/result/${jobId}`);
        if (result.data.status === "completed") break;
        await new Promise((r) => setTimeout(r, 2000));
      }

      const reply: string = result.data?.result?.reply ?? "Yanıt alınamadı";

      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}-ai`, role: "assistant", text: reply },
      ]);
    } catch (e) {
      console.log("TEXT CHAT ERROR:", e);
    } finally {
      setSending(false);
    }
  };

  // ─── RENDER ───────────────────────────────────────────────
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={ccs.chatBackdrop}>
        <View style={[ccs.chatSheet, { backgroundColor: "rgba(16, 24, 45, 0.95)" }]}>

          {/* Header */}
          <View style={ccs.chatHeader}>
            <Text style={[ccs.chatTitle, { color: colors.text }]}>
              {t("favorites.aiChatTitle", "LLM Chat")}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Icon name="chevron-down" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Mesajlar */}
          <ScrollView
            ref={scrollRef}
            style={ccs.chatScroll}
            contentContainerStyle={ccs.chatScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((m) => {
              if (m.role === "assistant") {
                return (
                  <View key={m.id} style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
                    <View style={ccs.aiAvatar}>
                      <Icon name="sparkles" size={14} color="#fff" />
                    </View>
                    <View style={[ccs.chatBubble, ccs.chatBubbleAssistant]}>
                      <Text style={[ccs.chatBubbleText, { color: "#fff" }]}>{m.text}</Text>
                    </View>
                  </View>
                );
              }
              return (
                <View key={m.id} style={[ccs.chatBubble, ccs.chatBubbleUser]}>
                  <Text style={[ccs.chatBubbleText, { color: "#fff" }]}>{m.text}</Text>
                </View>
              );
            })}

            {sending && (
              <View style={[ccs.chatBubble, ccs.chatBubbleAssistant, { flexDirection: "row", gap: 6, alignItems: "center" }]}>
                <ActivityIndicator size="small" color={colors.text} />
                <Text style={[ccs.chatBubbleText, { color: "#fff" }]}>
                  {t("favorites.waitingForResponse", "Yanıt bekleniyor...")}
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Input Bar */}
          <View style={ccs.chatInputWrapper}>

            {/* 🎤 Mikrofon */}
            <TouchableOpacity
              style={[ccs.micButton, { backgroundColor: isListening ? "#ef4444" : "#14a5a3" }]}
              onPress={() => (isListening ? stopRecording() : startRecording())}
            >
              <Icon name={isListening ? "mic-circle" : "mic-outline"} size={22} color="#fff" />
            </TouchableOpacity>

            {/* ✏️ Text Input */}
            <TextInput
              style={ccs.chatInputNew}
              placeholder={t("favorites.aiChatPlaceholder", "Mesaj yaz...")}
              placeholderTextColor="#aaa"
              value={input}
              onChangeText={setInput}
              multiline
            />

            {/* 🚀 Gönder */}
            <TouchableOpacity
              style={[
                ccs.sendButton,
                { opacity: input.trim() && !sending ? 1 : 0.4, transform: [{ scale: input.trim() ? 1 : 0.9 }] },
              ]}
              disabled={!input.trim() || sending}
              onPress={handleSend}
            >
              <Icon name="paper-plane" size={18} color="#fff" />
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
  const [favorites, setFavorites] = useState<BackendProduct[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showCompare, setShowCompare] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const { colors } = useAppTheme();
  const { t } = useTranslation();
 const { language } = useLanguage();
 console.log('🌍 Aktif dil:', language); // ✅ ekle

  const jobId = useJobStore((s) => s.jobId);
  const jobStatus = useJobStore((s) => s.status);
  const jobResult = useJobStore((s) => s.result);
  const setJob = useJobStore((s) => s.setJob);
  const resetJob = useJobStore((s) => s.reset);

  useJobPolling({ intervalMs: 4000, stopWhenCompleted: true });

  const load = useCallback(async () => {
    try {
      const list = await getFavorites();
      console.log("FAVORITES LOADED:", list?.length, "items");
      setFavorites(list);
    } catch (e) {
      console.log("getFavorites error:", e);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; }, [load]);

  useEffect(() => {
    const runCategorize = async () => {
      try {
        await categorizeFavorites();
        setTimeout(() => loadRef.current(), 3000);
      } catch (e) {
        console.log("categorize effect error:", e);
      }
    };
    runCategorize();
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const categories = useMemo(() => {
    const set = new Set<string>();
    favorites.forEach((f) => set.add(f.category ?? "Diğer"));
    return Array.from(set);
  }, [favorites]);

  const filteredFavorites = useMemo(() => {
    if (!selectedCategory) return favorites;
    return favorites.filter((f) => f.category === selectedCategory);
  }, [favorites, selectedCategory]);

  const toggleSelect = (item: BackendProduct) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item.productPlatformId)) next.delete(item.productPlatformId);
      else next.add(item.productPlatformId);
      return next;
    });
  };

  const selectionMode = selected.size > 0;
  const canCompare = selected.size >= 2;
  const empty = favorites.length === 0;

  const chosen = useMemo(
    () => favorites.filter((p) => selected.has(p.productPlatformId)),
    [favorites, selected]
  );

  const queueLoading = jobStatus === "pending" || jobStatus === "running";

  const uiResult = useMemo(() => {
    if (jobStatus === "completed" && jobResult) {
      console.log("JOB RESULT RAW:", jobResult);
      return {
        sessionId:
          jobResult.sessionId ??
          jobResult.result?.sessionId ??
          jobResult.jobId ??
          null,
        data: jobResult.result ?? jobResult,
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
        const localProducts = chosen.map((p) => ({
          name: String((p as any).productName || (p as any).name || "Ürün"),
          price: String((p as any).price ?? ""),
          description: String(
            (p as any).productDescription || (p as any).description || (p as any).productName || ""
          ),
          platform: String((p as any).platformName ?? "unknown"),
        }));
        const started = await startLocalLLMCompare({ products: localProducts, language  });
        if (!started?.jobId) throw new Error("Job başlatılamadı: jobId gelmedi.");
        setJob(started.jobId, started.status ?? "pending");
        return;
      }

      if (mode === "cloud") {
        const urls = chosen.map((p) => p.productPlatformId);
        const started = await startCloudLLMCompare({ urls, language });
        if (!started?.jobId) throw new Error("Cloud job başlatılamadı: jobId gelmedi.");
        setJob(started.jobId, started.status ?? "pending");
        return;
      }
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

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <FlatList
        data={filteredFavorites}
        keyExtractor={(item) => item.productPlatformId}
        renderItem={({ item }) => (
          <ProductCard
            item={item}
            selectable={selectionMode}
            selected={selected.has(item.productPlatformId)}
            onToggleSelect={() => toggleSelect(item)}
            onFavoriteChange={load}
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

            {categories.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 12 }}
                contentContainerStyle={{ paddingRight: 16 }}
              >
                <TouchableOpacity
                  onPress={() => setSelectedCategory(null)}
                  style={[s.categoryChip, !selectedCategory && { backgroundColor: colors.primary }]}
                >
                  <Text style={[s.categoryChipText, !selectedCategory && { color: colors.background }]}>
                    Tümü
                  </Text>
                </TouchableOpacity>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[s.categoryChip, selectedCategory === cat && { backgroundColor: colors.primary }]}
                  >
                    <Text style={[s.categoryChipText, selectedCategory === cat && { color: colors.background }]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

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
          style={[s.fab, { backgroundColor: colors.primary }, (!canCompare || submitting) && s.fabDisabled]}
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
        onClose={() => setShowCompare(false)}
      />

      <ChatModal
        visible={showChat}
        onClose={() => setShowChat(false)}
        sessionId={uiResult?.sessionId ?? null}
      />

      {!showCompare && (
        <TouchableOpacity
          activeOpacity={0.8}
          style={s.chatFabFixed}
          onPress={() => {
            console.log("CHAT SESSION:", uiResult?.sessionId);
            setShowChat(true);
          }}
        >
          <Icon name="chatbubble-ellipses-outline" size={24} color={colors.primary} />
          <Text style={[s.chatFabLabel, { color: colors.primary }]}>AI Chat</Text>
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
    marginBottom: 12,
    position: "relative",
  },
  title: { fontSize: 25, fontFamily: Fonts.semiBold, textAlign: "center" },
  cancelBtn: { position: "absolute", right: 0, paddingVertical: 4, paddingHorizontal: 12, borderRadius: 8 },
  cancelText: { fontSize: 14, fontFamily: Fonts.semiBold },
  list: { paddingBottom: 96, paddingHorizontal: 16 },
  muted: { textAlign: "center", fontFamily: Fonts.semiBold, marginBottom: 8 },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 90,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    elevation: 2,
    marginBottom: 10,
  },
  chatFabFixed: {
    position: "absolute",
    left: 16,
    bottom: 90,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "column",
    gap: 2,
  },
  chatFabLabel: { fontSize: 15, fontFamily: Fonts.semiBold, marginBottom: 10 },
  categoryChip: { paddingVertical: 6, paddingHorizontal: 14, backgroundColor: "#2a2f3a", borderRadius: 20, marginRight: 8 },
  categoryChipText: { color: "#fff", fontSize: 13, fontFamily: Fonts.semiBold },
  fabText: { fontFamily: Fonts.semiBold, fontSize: 15 },
  fabCount: { fontFamily: Fonts.semiBold, paddingHorizontal: 8, borderRadius: 10, overflow: "hidden" },
  fabDisabled: { opacity: 0.4 },
});

const ccs = StyleSheet.create({
  chatBackdrop: {
    flex: 1,
    width: "100%",
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  chatSheet: {
    width: "100%",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    maxHeight: "85%",
  },
  chatHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
  chatTitle: { fontFamily: Fonts.semiBold, fontSize: 17 },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#14a5a3",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  chatScroll: { flexGrow: 0, maxHeight: "90%", marginTop: 4, marginBottom: 8 },
  chatScrollContent: { paddingVertical: 4, paddingBottom: 16 },
  chatBubble: { maxWidth: "80%", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, marginBottom: 8 },
  chatBubbleUser: {
    alignSelf: "flex-end",
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#14a5a3",
    marginBottom: 14,
    elevation: 3,
  },
  chatBubbleAssistant: {
    alignSelf: "flex-start",
    backgroundColor: "#193070",
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  chatBubbleText: { fontSize: 13, lineHeight: 18 },
  chatInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 30,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
  },
  chatInputNew: {
    flex: 1,
    color: "#fff",
    fontSize: 14,
    paddingHorizontal: 10,
    fontFamily: Fonts.medium,
    maxHeight: 80,
  },
  micButton: { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center" },
  sendButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#14a5a3", justifyContent: "center", alignItems: "center" },
});