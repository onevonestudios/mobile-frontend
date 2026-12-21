import { api, apiForm } from "@/lib/api/client";
import { getAccessToken } from "@/lib/auth/tokenMemory";
import type {
  FcMobilePricing,
  FcMobileStatus,
  Leaderboard,
  MatchRoom,
  MatchRoomChatList,
  MatchRoomChatMessage,
  MobileLobby,
  MobileLobbyAction,
  MobilePlatform,
  QueueState,
  RecentMatch,
  RoomResume,
  SessionUser,
  StreamGate,
  StreamPlatform,
  PrizePeriodKind,
  PrizePeriodSummary,
} from "@/lib/api/types";

export const authApi = {
  login: (email: string, password: string) =>
    api<{ accessToken: string; user: SessionUser }>("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),
  register: (email: string, password: string) =>
    api<{ user: SessionUser }>("/auth/register-fc-mobile", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),
  verifyEmail: (email: string, otp: string) =>
    api<null>("/auth/verify-email", { method: "POST", body: { email, otp }, auth: false }),
  resendVerification: (email: string) =>
    api<null>("/auth/resend-verification", { method: "POST", body: { email }, auth: false }),
  forgotPassword: (email: string) =>
    api<null>("/auth/forgot-password", { method: "POST", body: { email }, auth: false }),
  resetPassword: (token: string, password: string) =>
    api<null>("/auth/reset-password", { method: "POST", body: { token, password }, auth: false }),
    logout: async () => {
    try {
      if (getAccessToken()) {
        try {
          await api<null>("/fc-mobile/presence/leave", { method: "POST", body: {} });
        } catch {
          /* logout still proceeds */
        }
        await api<null>("/auth/logout", { method: "POST" });
      }
    } catch {
      /* still clear the refresh cookie */
    }
    try {
      await api<null>("/auth/logout-session", { method: "POST", auth: false });
    } catch {
      /* local sign-out still proceeds */
    }
    return null;
  },
  me: () => api<SessionUser>("/users/me"),
  streamLinkUrl: (provider: "twitch" | "youtube", redirect: string) =>
    api<{ authorizationUrl: string }>("/auth/oauth/link-session", {
      method: "POST",
      body: { provider, redirect },
    }),
};

export function periodQuery(kind: PrizePeriodKind, date?: string): string {
  const params = new URLSearchParams({ period: kind === "MONTH" ? "month" : "day" });
  if (date) params.set("date", date);
  return params.toString();
}

export const fcMobileApi = {
  resume: () => api<RoomResume>("/fc-mobile/resume"),
  status: () => api<FcMobileStatus>("/fc-mobile/me"),
  recentMatches: () => api<RecentMatch[]>("/fc-mobile/me/recent-matches"),
  dismissWelcome: () => api<null>("/fc-mobile/me/welcome/dismiss", { method: "PUT" }),
  saveProfile: (platform: MobilePlatform | null | undefined, inGameName: string) =>
    api<NonNullable<FcMobileStatus["profile"]>>("/fc-mobile/me/profile", {
      method: "PUT",
      body: { platform, inGameName },
    }),
  savePhone: (phone: string) =>
    api<{ phone: string; phoneLocal: string }>("/fc-mobile/me/phone", {
      method: "PUT",
      body: { phone },
    }),
  buyDayPass: () => api<{ day: string; coins: number; alreadyOwned: boolean }>("/fc-mobile/day-pass", { method: "POST" }),
  startDayPassVas: (phone: string) =>
    api<{
      phone: string;
      phoneLocal: string;
      keyword: string;
      shortCode: string;
      instruction: string;
      alreadyOwned: boolean;
    }>("/fc-mobile/day-pass/vas/start", { method: "POST", body: { phone } }),
  completeDayPassVas: () =>
    api<{ day: string; coins: number; alreadyOwned: boolean; source: "VAS" }>(
      "/fc-mobile/day-pass/vas/complete",
      { method: "POST" },
    ),
  joinQueue: () => api<QueueState>("/fc-mobile/queue", { method: "POST" }),
  retryRoom: () => api<QueueState>("/fc-mobile/queue/retry-room", { method: "POST" }),
  pollQueue: () => api<QueueState>("/fc-mobile/queue"),
  cancelQueue: () => api<QueueState>("/fc-mobile/queue", { method: "DELETE" }),
  heartbeat: () => api<{ playersOnline: number }>("/fc-mobile/presence", { method: "POST" }),
  addFunds: (amountNaira: number) =>
    api<{ clientSecret: string; paymentIntentId: string; amountNaira: number; amountKobo: number }>(
      "/wallet/add-funds",
      { method: "POST", body: { amountNaira } }
    ),
  pricing: () => api<FcMobilePricing>("/fc-mobile/pricing", { auth: false }),
  leaderboard: (kind: PrizePeriodKind, date?: string) =>
    api<Leaderboard>(`/fc-mobile/leaderboard?${periodQuery(kind, date)}`, { auth: false }),
  periods: (kind: PrizePeriodKind) =>
    api<PrizePeriodSummary[]>(`/fc-mobile/periods?${periodQuery(kind)}`, { auth: false }),
};

export const matchRoomApi = {
  get: (roomCode: string) => api<MatchRoom>(`/match-rooms/${roomCode}`),
  join: (roomCode: string) => api<unknown>("/match-rooms/join", { method: "POST", body: { roomCode } }),
  streamGate: (roomCode: string) => api<StreamGate>(`/match-rooms/${roomCode}/stream-gate`),
  activateStream: (roomCode: string, platform: StreamPlatform) =>
    api<unknown>(`/match-rooms/${roomCode}/stream-activation`, { method: "POST", body: { platform } }),
  mobileLobby: (roomCode: string) => api<MobileLobby>(`/match-rooms/${encodeURIComponent(roomCode)}/mobile-lobby`),
  updateMobileLobby: (roomCode: string, body: MobileLobbyAction) =>
    api<MobileLobby>(`/match-rooms/${encodeURIComponent(roomCode)}/mobile-lobby`, { method: "POST", body }),
  setPresentation: (roomCode: string, body: { mobileLobbyRevision: number; side?: "HOME" | "AWAY"; kitColor?: string }) =>
    api<unknown>(`/match-rooms/${roomCode}/stream-presentation`, { method: "PATCH", body }),
  start: (roomCode: string, mobileLobbyRevision: number) =>
    api<unknown>(`/match-rooms/${roomCode}/start`, { method: "POST", body: { mobileLobbyRevision } }),
  cancel: (roomCode: string) => api<{ cancelled: boolean }>(`/match-rooms/${roomCode}/cancel`, { method: "POST" }),
  end: (roomCode: string, player1Score: number, player2Score: number) =>
    api<unknown>("/match-rooms/end", { method: "POST", body: { roomCode, player1Score, player2Score } }),
  confirmScore: (roomCode: string, player1Score: number, player2Score: number) =>
    api<unknown>(`/match-rooms/${roomCode}/confirm-score`, {
      method: "POST",
      body: { player1Score, player2Score },
    }),
  reportDisconnect: (roomCode: string) =>
    api<unknown>(`/match-rooms/${roomCode}/report-disconnect`, { method: "POST", body: {} }),
  listChat: (roomCode: string, limit = 50) =>
    api<MatchRoomChatList>(`/match-rooms/${encodeURIComponent(roomCode)}/chat?limit=${limit}`),
  sendChat: (roomCode: string, text: string) =>
    api<MatchRoomChatMessage>(`/match-rooms/${encodeURIComponent(roomCode)}/chat`, {
      method: "POST",
      body: { text },
    }),
  markChatRead: (roomCode: string) =>
    api<{ unreadCount: number }>(`/match-rooms/${encodeURIComponent(roomCode)}/chat/read`, {
      method: "POST",
      body: {},
    }),
  sendChatImage: (roomCode: string, file: File, caption?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (caption) form.append("text", caption);
    return apiForm<MatchRoomChatMessage>(`/match-rooms/${encodeURIComponent(roomCode)}/chat/image`, form);
  },
};
