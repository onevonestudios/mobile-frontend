import type { MobilePlatform, PrizePeriodKind } from "@/lib/api/types";

/** Display a stored 234… MSISDN as a local 0-prefix number. */
export function formatLocalNgPhone(msisdn: string | null | undefined): string {
  if (!msisdn) return "";
  const digits = msisdn.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) return `0${digits.slice(3)}`;
  return msisdn;
}

export function formatPlayersOnline(count: number): string {
  if (count <= 0) return "Be the first in";
  if (count === 1) return "1 player online";
  return `${count.toLocaleString("en-NG")} players online`;
}

export function formatCoins(coins: number): string {
  return `${coins.toLocaleString("en-NG")} ${coins === 1 ? "coin" : "coins"}`;
}

/** "2026-12-15" → "Tue 15 Dec"; a month start "2026-12-01" → "December 2026". */
export function periodLabel(kind: PrizePeriodKind, periodStart: string): string {
  const date = new Date(`${periodStart}T00:00:00Z`);
  if (kind === "MONTH") {
    return date.toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  return date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** Short naira amount for coins (1 coin = ₦1): 5000 → "₦5k", 1500000 → "₦1.5m". */
export function formatNairaCompact(coins: number): string {
  const compact = (value: number, unit: string) => `₦${Number(value.toFixed(1)).toLocaleString("en-NG")}${unit}`;
  if (coins >= 1_000_000) return compact(coins / 1_000_000, "m");
  if (coins >= 1_000) return compact(coins / 1_000, "k");
  return `₦${coins.toLocaleString("en-NG")}`;
}

export function sumCoins(amounts: number[]): number {
  return amounts.reduce((total, coins) => total + coins, 0);
}

export function platformLabel(platform: MobilePlatform | null | undefined): string {
  if (platform === "ANDROID") return "Android";
  if (platform === "IOS") return "iOS";
  return "—";
}

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Countdown text such as "2d 4h" or "35m" until `iso`; "now" once passed. */
export function timeUntil(iso: string, now: Date = new Date()): string {
  const ms = new Date(iso).getTime() - now.getTime();
  if (ms <= 0) return "now";
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(1, minutes)}m`;
}
