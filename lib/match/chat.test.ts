import { describe, expect, it } from "bun:test";
import type { MatchRoomChatMessage } from "@/lib/api/types";
import {
  MATCH_CHAT_MAX_IMAGE_BYTES,
  appendChatMessage,
  mergeMessages,
  validateChatImage,
} from "./chat";

function msg(partial: Partial<MatchRoomChatMessage> & Pick<MatchRoomChatMessage, "id" | "createdAt">): MatchRoomChatMessage {
  return {
    matchId: "m1",
    matchRoomId: "r1",
    text: "hi",
    imageUrl: null,
    senderId: "u1",
    senderName: "A",
    senderRole: "USER",
    isAdmin: false,
    readAt: null,
    isRead: false,
    ...partial,
  };
}

describe("mergeMessages", () => {
  it("dedupes by id, prefers incoming fields, and sorts oldest first", () => {
    const older = msg({ id: "a", createdAt: "2026-12-17T10:00:00.000Z", text: "old", isRead: false });
    const newer = msg({ id: "b", createdAt: "2026-12-17T10:01:00.000Z", text: "new" });
    const updated = msg({
      id: "a",
      createdAt: "2026-12-17T10:00:00.000Z",
      text: "old",
      isRead: true,
      readAt: "2026-12-17T10:02:00.000Z",
    });
    expect(mergeMessages([newer, older], [updated])).toEqual([updated, newer]);
  });

  it("appends a live socket message that is not already in history", () => {
    const history = [msg({ id: "a", createdAt: "2026-12-17T10:00:00.000Z" })];
    const live = msg({ id: "c", createdAt: "2026-12-17T10:03:00.000Z", text: "live" });
    expect(mergeMessages(history, [live]).map((m) => m.id)).toEqual(["a", "c"]);
  });
});

describe("appendChatMessage", () => {
  it("counts an incoming message once across a poll and repeated socket deliveries", () => {
    const incoming = msg({ id: "a", createdAt: "2026-12-17T10:00:00Z" });
    const first = appendChatMessage(undefined, incoming, "me");
    expect(first.unreadCount).toBe(1);
    const poll = { messages: [incoming], hasMore: true, unreadCount: 3 };
    expect(appendChatMessage(poll, incoming, "me")).toEqual(poll);
  });

  it("shows a sent message only once without increasing unread", () => {
    const own = msg({ id: "b", senderId: "me", createdAt: "2026-12-17T11:00:00Z" });
    const first = appendChatMessage(undefined, own, "me");
    expect(appendChatMessage(first, own, "me")).toEqual({ messages: [own], unreadCount: 0, hasMore: false });
  });
});

describe("validateChatImage", () => {
  it("accepts png/jpeg under the size cap", () => {
    expect(validateChatImage({ type: "image/png", size: 1024 })).toBeNull();
    expect(validateChatImage({ type: "image/jpeg", size: MATCH_CHAT_MAX_IMAGE_BYTES })).toBeNull();
  });

  it("rejects other types and oversized files", () => {
    expect(validateChatImage({ type: "image/gif", size: 10 })).toBe("Only PNG or JPG images are supported");
    expect(validateChatImage({ type: "image/png", size: MATCH_CHAT_MAX_IMAGE_BYTES + 1 })).toBe(
      "Image must be at most 8MB",
    );
  });
});
