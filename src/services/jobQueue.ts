export {};

import { api } from "../lib/api";

export type JobStatus = "idle" | "pending" | "running" | "completed" | "failed";

export type LocalLLMProductPayload = {
  name: string;
  price: string;
  description: string;
  platform: string;
};

export type StartComparePayload = {
  products: LocalLLMProductPayload[];
};

// ✅ YENİ: Cloud LLM URL payload tipi
export type StartCloudComparePayload = {
  urls: string[]; // URL array
};

export type StartJobResponse = {
  jobId: string;
  status?: JobStatus;
};

export type JobResultResponse = {
  jobId: string;
  status: JobStatus;
  sessionId?: string;
  result?: any;
  errorMessage?: string;
};

// ─────────────────────────────────────────────
// LOCAL LLM
// ─────────────────────────────────────────────

export const startLocalLLMCompare = async (
  payload: StartComparePayload
): Promise<StartJobResponse> => {
  const resp = await api.post("/api/ProductCompare/localllmcompare", payload);
  console.log("LOCAL_LLM_START_RESPONSE:", resp.data);

  const jobId = resp.data?.jobId ?? resp.data?.data?.jobId;
  if (!jobId) throw new Error("Job başlatma cevabı beklenen formatta değil (jobId yok).");

  return { jobId, status: resp.data?.status ?? "pending" };
};

export const getLocalLLMCompareResult = async (
  jobId: string
): Promise<JobResultResponse> => {
  const resp = await api.get(`/api/ProductCompare/localllmcompare/${jobId}`);
  const body = resp.data ?? {};

  return {
    jobId: body.jobId ?? jobId,
    status: (body.status ?? body.Status ?? "running").toLowerCase() as JobStatus,
    sessionId: body.sessionId ?? body.SessionId ?? undefined,
    result: body.data ?? body.result ?? body.Result ?? undefined,
    errorMessage: body.errorMessage ?? body.ErrorMessage ?? body.error ?? body.Error ?? undefined,
  };
};

// ─────────────────────────────────────────────
// CLOUD LLM
// ─────────────────────────────────────────────

// ✅ payload tipi StartCloudComparePayload olarak değişti (URL array)
export const startCloudLLMCompare = async (
  payload: StartCloudComparePayload
): Promise<StartJobResponse> => {
  const resp = await api.post("/api/ProductCompare/cloudllmcompare", payload);
  console.log("CLOUD_LLM_START_RESPONSE:", resp.data);

  const jobId = resp.data?.jobId ?? resp.data?.data?.jobId;
  if (!jobId) throw new Error("Cloud LLM job başlatma cevabı beklenen formatta değil (jobId yok).");

  return { jobId, status: resp.data?.status ?? "pending" };
};

export const getCloudLLMCompareResult = async (
  jobId: string
): Promise<JobResultResponse> => {
  const resp = await api.get(`/api/ProductCompare/cloudllmcompare/${jobId}`);
  const body = resp.data ?? {};

  return {
    jobId: body.jobId ?? jobId,
    status: (body.status ?? body.Status ?? "running").toLowerCase() as JobStatus,
    sessionId: body.sessionId ?? body.SessionId ?? undefined,
    result: body.data ?? body.result ?? body.Result ?? undefined,
    errorMessage: body.errorMessage ?? body.ErrorMessage ?? body.error ?? body.Error ?? undefined,
  };
};