import type { MatchRoomChatList, MatchRoomChatMessage } from "@/lib/api/types";

export const MATCH_CHAT_MAX_LENGTH = 2000;
export const MATCH_CHAT_MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MATCH_CHAT_IMAGE_MIMES = ["image/png", "image/jpeg", "image/jpg"] as const;
export const MATCH_CHAT_POLL_MS = 4000;

export function mergeMessages(
  existing: MatchRoomChatMessage[],
  incoming: MatchRoomChatMessage[],
): MatchRoomChatMessage[] {
  const byId = new Map<string, MatchRoomChatMessage>();
  for (const m of existing) byId.set(m.id, m);
  for (const m of incoming) byId.set(m.id, m);
  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

/** A send response, socket event and poll can all carry the same message. */
export function appendChatMessage(
  previous: MatchRoomChatList | undefined,
  message: MatchRoomChatMessage,
  currentUserId: string,
): MatchRoomChatList {
  const existing = previous?.messages ?? [];
  const incoming = message.senderId !== currentUserId && !existing.some((m) => m.id === message.id);
  return {
    messages: mergeMessages(existing, [message]),
    hasMore: previous?.hasMore ?? false,
    unreadCount: (previous?.unreadCount ?? 0) + Number(incoming),
  };
}

export function formatChatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function validateChatImage(file: { type: string; size: number }): string | null {
  if (!MATCH_CHAT_IMAGE_MIMES.includes(file.type as (typeof MATCH_CHAT_IMAGE_MIMES)[number])) {
    return "Only PNG or JPG images are supported";
  }
  if (file.size > MATCH_CHAT_MAX_IMAGE_BYTES) {
    return `Image must be at most ${MATCH_CHAT_MAX_IMAGE_BYTES / (1024 * 1024)}MB`;
  }
  return null;
}
