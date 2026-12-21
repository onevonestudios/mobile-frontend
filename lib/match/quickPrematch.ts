import type { MatchRoomSide, SessionUser, StreamPlatform } from "@/lib/api/types";
import { validMatchCode, validMatchUrl } from "./fcLobby";
import { KIT_COLOR_PRESETS } from "./kit-color-presets";

export function parseInvite(input: string, roomCode: string, verification?: string | null) {
  const value = input.trim();
  if (validMatchUrl(value)) return { url: value };
  if (/^(?:https?:|[^\s/]+\.[a-z]{2,}\/)|\s/iu.test(value)) return null;
  return validMatchCode(value, roomCode, verification) ? { code: value } : null;
}

export const kitLabel = (hex?: string | null) =>
  KIT_COLOR_PRESETS.find(preset => preset.hex === hex?.toUpperCase())?.label;

export function readyDefaults(host: boolean, theirSide?: MatchRoomSide | null, theirKit?: string | null, saved?: string | null) {
  const home = theirSide ? theirSide === "AWAY" : host;
  const colors = [saved, home ? "#FFFFFF" : "#1A1A1A", "#FFFFFF", "#1A1A1A"];
  const kitColor = colors.find(color => kitLabel(color) && color?.toUpperCase() !== theirKit?.toUpperCase());
  return { side: home ? "HOME" as const : "AWAY" as const, kitColor: kitColor!.toUpperCase() };
}

export function rememberedKit(userId: string, value?: string) {
  const key = `fc-mobile:kit:${userId}`;
  try {
    if (value && kitLabel(value)) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    // Private browsing may disable storage. Readiness never depends on it.
    return null;
  }
}

// /users/me includes OAuth metadata beyond the shared session fields.
export function linkedChannels(user: SessionUser & { oauthAccounts?: { provider: string }[] }): StreamPlatform[] {
  const providers = user.oauthAccounts?.map(account => account.provider.toUpperCase());
  return (["TWITCH", "YOUTUBE"] as const).filter(platform => providers?.includes(platform));
}
