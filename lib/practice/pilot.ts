import { api, apiForm } from "@/lib/api/client";

export type Pilot = {
  eligible: boolean;
  state: "IDLE" | "SEARCHING" | "PAIRED" | "READY" | "PLAYING" | "ENDED" | "SUBMITTED";
  sessionId?: string;
  opponent?: string;
  consented?: boolean;
  opponentConsented?: boolean;
  recorder?: "me" | "opponent" | null;
  challenge?: string;
  invite?: string | null;
  ready?: boolean;
  opponentReady?: boolean;
  reported?: boolean;
  uploadedBytes?: number;
  totalBytes?: number;
  expiresAt?: string;
};

export type Command =
  | { action: "join" | "leave" | "consent" | "volunteer" | "ready" | "end" }
  | { action: "report"; goalsFor: number; goalsAgainst: number }
  | { action: "invite"; invite: string };

export function practiceReport(yours: string, theirs: string): Extract<Command, { action: "report" }> | undefined {
  if (!/^\d{1,2}$/.test(yours) || !/^\d{1,2}$/.test(theirs)) return;
  return { action: "report", goalsFor: Number(yours), goalsAgainst: Number(theirs) };
}

const path = "/fc-mobile/practice";
export const pilotQuery = {
  queryKey: ["fc-mobile", "private-recording"] as const,
  queryFn: () => api<Pilot>(path),
  gcTime: 0,
  retry: false,
};

export function updatePilot(command: Command, sessionId?: string) {
  return api<Pilot>(path, {
    method: "POST",
    body: command.action === "join" ? command : { ...command, sessionId },
  });
}

const chunkSize = 4 * 1024 * 1024;
export const recordingTypes = ["video/mp4", "video/quicktime", "video/x-m4v"];

export function recordingError(file: File) {
  if (!file.size || !recordingTypes.includes(file.type)) return "Choose a non-empty MP4, MOV or M4V video.";
  if (file.size > 512 * 1024 * 1024) return "Choose a video of 512 MiB or less.";
}

// Hash ordered chunk digests to bind retries to the same content without loading a whole video.
async function fingerprint(file: File, signal: AbortSignal) {
  const hashes = new Uint8Array(32 * Math.ceil(file.size / chunkSize));
  for (let start = 0; start < file.size; start += chunkSize) {
    signal.throwIfAborted();
    const bytes = await file.slice(start, start + chunkSize).arrayBuffer();
    hashes.set(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), 32 * (start / chunkSize));
  }
  const digest = await crypto.subtle.digest("SHA-256", hashes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

type Receipt = { uploadedBytes: number; complete: boolean };

export async function uploadVideo(id: string, file: File, signal: AbortSignal, progress: (bytes: number) => void) {
  const error = recordingError(file);
  if (error) throw new Error(error);
  const uploadId = await fingerprint(file, signal);
  signal.throwIfAborted();
  const session = await pilotQuery.queryFn();
  if (!session?.eligible || session.sessionId !== id || session.state !== "ENDED" ||
      !session.consented || !session.opponentConsented || !session.reported || session.recorder !== "me") {
    throw new Error("Recording permission is no longer available.");
  }
  let offset = session.uploadedBytes ?? 0;
  if (!Number.isSafeInteger(offset) || offset < 0 || offset >= file.size ||
      (session.totalBytes && session.totalBytes !== file.size)) {
    throw new Error("Check the session and select the original recording to resume.");
  }
  signal.throwIfAborted();
  progress(offset);
  while (offset < file.size) {
    signal.throwIfAborted();
    const next = Math.min(file.size, offset + chunkSize);
    const form = new FormData();
    form.set("uploadId", uploadId);
    form.set("offset", String(offset));
    form.set("total", String(file.size));
    form.set("file", new File([file.slice(offset, next)], "recording", { type: file.type }));
    const receipt = await apiForm<Receipt>(`${path}/${encodeURIComponent(id)}/chunks`, form);
    signal.throwIfAborted();
    if (receipt?.uploadedBytes !== next || receipt.complete !== (next === file.size)) {
      throw new Error("Could not confirm upload progress. Retry with the same video.");
    }
    offset = next;
    progress(offset);
  }
}
