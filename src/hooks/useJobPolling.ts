import { useEffect, useRef, useCallback } from "react";
import { AppState, AppStateStatus } from "react-native";
import { getLocalLLMCompareResult } from "../services/jobQueue";
import { useJobStore } from "../stores/jobStore";
import { showMessage } from "react-native-flash-message";
import Fonts from "../constants/Fonts";
import { RFValue } from "react-native-responsive-fontsize";

type Options = {
  intervalMs?: number;
  stopWhenCompleted?: boolean;
};

export function useJobPolling(options: Options = {}) {
  console.log("useJobPolling hook render ✅");

  const { intervalMs = 4000, stopWhenCompleted = true } = options;

  const { jobId, status, setStatus, setResult, setError } = useJobStore();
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
    console.log("POLL TICK ✅", { jobId, status });
    if (!jobId) return;

    try {
      const data = await getLocalLLMCompareResult(jobId);

      console.log("POLL =>", jobId, data.status, {
        hasResult: !!data.result,
        sessionId: data.sessionId,
      });

      if (data.status !== status) setStatus(data.status);

      if (data.status === "pending" && !pendingNotifiedRef.current) {
        pendingNotifiedRef.current = true;

        showMessage({
          message: "İşlem sıraya alındı ⏳",
          description: "İşleminiz kuyruğa eklendi. Başlayınca bilgilendireceğiz.",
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
          description: "Analiz devam ediyor. Tamamlandığında sizi bilgilendireceğiz.",
          type: "info",
          floating: true,
          titleStyle: { fontFamily: Fonts.bold, fontSize: RFValue(13) },
          textStyle: { fontFamily: Fonts.regular, fontSize: RFValue(12) },
        });
      }

      if (data.status === "completed") {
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
        return;
      }
    } catch (e: any) {
      console.log("POLL ERROR ❌", e?.message, e?.response?.data);
      setError(e?.message ?? "Sorgulama sırasında bir hata oluştu.");

      pendingNotifiedRef.current = false;
      runningNotifiedRef.current = false;

      if (stopWhenCompleted) stopPolling();
    }
  }, [jobId, status, setStatus, setResult, setError, stopWhenCompleted]);

  useEffect(() => {
    console.log("useJobPolling effect ✅", { jobId, status });

    pendingNotifiedRef.current = false;
    runningNotifiedRef.current = false;

    const canPoll = !!jobId && status !== "completed" && status !== "failed";

    const startPolling = () => {
      console.log("START_POLLING?", { jobId, status, canPoll });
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
