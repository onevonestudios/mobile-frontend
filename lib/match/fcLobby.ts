import type { MatchRoom, MatchRoomChatMessage } from "@/lib/api/types";

const prefix = "FC Mobile match code: ";
export const shareCode = (code: string) => `${prefix}${code.trim()}`;
export const confirmLobby = (code: string) => `I’m in the FC Mobile lobby: ${code}`;

export function validMatchCode(value: string, roomCode: string, verification?: string | null) {
  const code = value.trim();
  return /^[a-z0-9-]{1,64}$/i.test(code) && /[a-z0-9]/i.test(code)
    && ![roomCode, verification].some(other => other?.toLowerCase() === code.toLowerCase());
}

type LobbyRoom = Pick<MatchRoom, "id" | "roomCode" | "verificationCode"> & {
  match: Pick<MatchRoom["match"], "id" | "player1Id" | "player2Id">;
};
type LobbyMessage = Pick<MatchRoomChatMessage, "id" | "senderId" | "isAdmin" | "matchId" | "matchRoomId" | "text">;

/** Chat is ordered oldest first. A new invitation supersedes both players' previous confirmations. */
export function fcLobby(room: LobbyRoom, userId: string, messages: LobbyMessage[]) {
  const players = [room.match.player1Id, room.match.player2Id];
  let invite: { id: string; code: string; senderId: string } | null = null;
  const confirmed = new Set<string>();
  for (const message of messages) {
    const { senderId, text } = message;
    if (!text || message.isAdmin || !players.includes(senderId) || message.matchId !== room.match.id
      || message.matchRoomId !== room.id) continue;
    if (text.startsWith(prefix)) {
      const code = text.slice(prefix.length).trim();
      if (!validMatchCode(code, room.roomCode, room.verificationCode)) continue;
      invite = { id: message.id, code, senderId };
      confirmed.clear();
    } else if (invite && text === confirmLobby(invite.code)) {
      confirmed.add(senderId);
    }
  }
  return {
    invite,
    mine: confirmed.has(userId),
    opponent: players.some(id => id !== userId && confirmed.has(id)),
    ready: confirmed.size === 2,
  };
}
