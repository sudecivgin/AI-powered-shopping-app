import { create } from "zustand";
import type { JobStatus, JobResultResponse } from "../services/jobQueue";

type JobState = {
  jobId: string | null;
  status: JobStatus;
  result: JobResultResponse | null;
  startedAt: number | null;
  error: string | null;

  sessionId: string | null;

  setJob: (jobId: string, status?: JobStatus) => void;
  setStatus: (status: JobStatus) => void;
  setResult: (r: JobResultResponse) => void;
  setError: (msg: string) => void;

  setSessionId: (sid: string | null) => void;

  reset: () => void;
};

export const useJobStore = create<JobState>((set) => ({
  jobId: null,
  status: "idle",
  result: null,
  startedAt: null,
  error: null,
  sessionId: null,

  setJob: (jobId, status = "pending") =>
    set({ jobId, status, startedAt: Date.now(), result: null, error: null }),

  setStatus: (status) => set({ status }),

  setResult: (r) =>
    set({
      result: r,
      status: r.status,
      error: null,
      sessionId: r.sessionId ?? null,
    }),

  setError: (msg) => set({ error: msg, status: "failed" }),

  setSessionId: (sid) => set({ sessionId: sid }),

  reset: () =>
    set({
      jobId: null,
      status: "idle",
      result: null,
      startedAt: null,
      error: null,
      sessionId: null,
    }),
}));




