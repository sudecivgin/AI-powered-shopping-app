import { useEffect, useRef, useCallback } from "react";
import { AppState, AppStateStatus } from "react-native";
import { getCloudLLMCompareResult, getLocalLLMCompareResult } from "../services/jobQueue";
import { useJobStore } from "../stores/jobStore";
import { showMessage } from "react-native-flash-message";
import Fonts from "../constants/Fonts";
import { RFValue } from "react-native-responsive-fontsize";
import { getLlmMode } from "../services/llm";

type Options = {
  intervalMs?: number;
  stopWhenCompleted?: boolean;
};

export function useJobPolling(options: Options = {}) {
  const { intervalMs = 4000, stopWhenCompleted = true } = options;

  // ✅ Zustand selector ile subscribe
  const jobId = useJobStore((s) => s.jobId);
  const status = useJobStore((s) => s.status);
  const setStatus = useJobStore((s) => s.setStatus);
  const setResult = useJobStore((s) => s.setResult);
  const setError = useJobStore((s) => s.setError);
  const setSessionId = useJobStore((s) => s.setSessionId);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pendingNotifiedRef = useRef(false);
  const runningNotifiedRef = useRef(false);

  const stopPolling = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
      console.log("STOP_POLLING ✅");
    }
  };

  const poll = useCallback(async () => {
    if (!jobId) return;

    try {
      const mode = getLlmMode();

      const data =
        mode === "cloud"
          ? await getCloudLLMCompareResult(jobId)
          : await getLocalLLMCompareResult(jobId);

      console.log("POLL =>", jobId, data.status, {
        hasResult: !!data.result,
        sessionId: data.sessionId,
      });

      if (data.status !== status) {
        setStatus(data.status);
      }

      if (data.status === "pending" && !pendingNotifiedRef.current) {
        pendingNotifiedRef.current = true;

        showMessage({
          message: "İşlem sıraya alındı ⏳",
          description: "İşleminiz kuyruğa eklendi.",
          type: "info",
          floating: true,
          titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
          textStyle: { fontFamily: Fonts.regular, fontSize: RFValue(12) },
        });
      }

      if (data.status === "running" && !runningNotifiedRef.current) {
        runningNotifiedRef.current = true;

        showMessage({
          message: "İşlem işleniyor 🧠",
          description: "Analiz devam ediyor.",
          type: "info",
          floating: true,
          titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
          textStyle: { fontFamily: Fonts.regular, fontSize: RFValue(12) },
        });
      }

      // ✅ COMPLETED
      if (data.status === "completed") {
        if (data.sessionId) {
          setSessionId(data.sessionId);
        }

        setResult(data);

        showMessage({
          message: "Analiz Tamamlandı ✅",
          description: "Sonuçlar hazır!",
          type: "success",
          floating: true,
          duration: 4000,
          titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
          textStyle: { fontFamily: Fonts.regular, fontSize: RFValue(12) },
        });

        pendingNotifiedRef.current = false;
        runningNotifiedRef.current = false;

        if (stopWhenCompleted) stopPolling();
        return;
      }

      if (data.status === "failed") {
        setError(data.errorMessage ?? "İş başarısız oldu.");

        showMessage({
          message: "Analiz Başarısız ❌",
          description: data.errorMessage ?? "Bir hata oluştu.",
          type: "danger",
          floating: true,
          titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
          textStyle: { fontFamily: Fonts.regular, fontSize: RFValue(12) },
        });

        pendingNotifiedRef.current = false;
        runningNotifiedRef.current = false;

        if (stopWhenCompleted) stopPolling();
      }
    } catch (e: any) {
      console.log("POLL ERROR ❌", e?.message);

      setError(e?.message ?? "Sorgulama sırasında bir hata oluştu.");

      pendingNotifiedRef.current = false;
      runningNotifiedRef.current = false;

      if (stopWhenCompleted) stopPolling();
    }
  }, [jobId, status, setStatus, setResult, setError, setSessionId, stopWhenCompleted]);

  useEffect(() => {
    const canPoll = !!jobId && status !== "completed" && status !== "failed";

    const startPolling = () => {
      if (!timerRef.current && canPoll) {
        poll();
        timerRef.current = setInterval(poll, intervalMs);
      }
    };

    if (canPoll) startPolling();
    else stopPolling();

    const handleAppStateChange = (next: AppStateStatus) => {
      if (next === "active") startPolling();
      else stopPolling();
    };

    const sub = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      sub.remove();
      stopPolling();
    };
  }, [jobId, status, intervalMs, poll]);
}