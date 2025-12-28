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

export type StartJobResponse = {
  jobId: string;
  status?: JobStatus;
};

type ApiResponse<T> = {
  sessionId?: string | null;
  data?: T;
  durationMs?: number;
  message?: string;
};

export type JobResultResponse = {
  jobId: string;
  status: JobStatus;
  sessionId?: string;
  result?: any;
  errorMessage?: string;
};

/**
 * ✅ JOB BAŞLAT (LOCAL LLM)
 * .NET: POST /api/ProductCompare/localllmcompare
 * returns: ApiResponse { sessionId:null, data:{ jobId, status } }
 */
export const startLocalLLMCompare = async (
  payload: StartComparePayload
): Promise<StartJobResponse> => {
  const resp = await api.post<ApiResponse<StartJobResponse>>(
    "/api/ProductCompare/localllmcompare",
    payload
  );

  const inner = resp.data?.data;

  if (!inner?.jobId) {
    console.log("START_LOCAL_JOB_BAD_RESPONSE:", resp.data);
    throw new Error("Job başlatma cevabı beklenen formatta değil (jobId yok).");
  }

  return inner;
};

/**
 * ✅ JOB RESULT (POLL)
 * .NET: GET /api/ProductCompare/localllmcompare/result/{jobId}
 *
 * - pending/running: ApiResponse { data: { status, result?, error? } }
 * - completed:      ApiResponse { sessionId: "...", data: <FINAL_JSON> }
 */
export const getLocalLLMCompareResult = async (
  jobId: string
): Promise<JobResultResponse> => {
  const resp = await api.get<ApiResponse<any>>(
    `/api/ProductCompare/localllmcompare/result/${jobId}`
  );

  const wrapperSessionId = resp.data?.sessionId ?? undefined;
  const inner = resp.data?.data;

  if (inner == null) {
    return { jobId, status: "running", sessionId: wrapperSessionId };
  }

  const rawStatus =
    inner.status ?? inner.Status ?? inner.jobStatus ?? inner.JobStatus ?? null;

  if (typeof rawStatus === "string") {
    const normalizedStatus = String(rawStatus).toLowerCase() as JobStatus;

    const result =
      inner.result ?? inner.Result ?? inner.data ?? inner.Data ?? undefined;

    const errorMessage =
      inner.errorMessage ??
      inner.ErrorMessage ??
      inner.error ??
      inner.Error ??
      inner.message ??
      inner.Message ??
      undefined;

    return {
      jobId,
      status: normalizedStatus || "running",
      sessionId: wrapperSessionId ?? inner.sessionId ?? inner.SessionId,
      result,
      errorMessage,
    };
  }

  if (wrapperSessionId) {
    return {
      jobId,
      status: "completed",
      sessionId: wrapperSessionId,
      result: inner,
    };
  }

  return { jobId, status: "running", sessionId: wrapperSessionId };
};
