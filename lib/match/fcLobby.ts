import type { MobileLobby } from "@/lib/api/types";

export function validMatchCode(value: string, roomCode: string, verification?: string | null) {
  const code = value.trim();
  return code.length > 0 && code.length <= 128 && !/[\p{Cc}\p{Cf}]|:\/\/|^www\./iu.test(code)
    && ![roomCode, verification].some(other => other?.toUpperCase() === code.normalize("NFKC").toUpperCase());
}

/** Validate without reserializing EA's original invite or dropping its query string. */
export function validMatchUrl(value: string) {
  if (!/^https:\/\/s\.fcm\.ea\.com\//i.test(value) || /[\s\\\p{Cc}]/u.test(value)) return false;
  try {
    const url = new URL(value);
    return url.href.length <= 2048 && !!decodeURIComponent(url.pathname).replaceAll("/", "").trim();
  } catch {
    return false;
  }
}

export function fcLobby(state: MobileLobby, userId: string, isP1: boolean, roomCode: string, verification?: string | null) {
  const code = state.code && validMatchCode(state.code, roomCode, verification) ? state.code : null;
  const url = state.url && validMatchUrl(state.url) ? state.url : null;
  return {
    code, url,
    claimed: !!state.hostId,
    takeoverInSeconds: state.takeoverInSeconds ?? null,
    expiresAt: state.expiresAt,
    host: state.hostId === userId,
    mine: isP1 ? state.confirmedPlayer1 : state.confirmedPlayer2,
    opponent: isP1 ? state.confirmedPlayer2 : state.confirmedPlayer1,
    ready: !!state.hostId && !!(code || url) && state.confirmedPlayer1 && state.confirmedPlayer2,
    revision: state.revision,
  };
}
