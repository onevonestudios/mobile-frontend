import { describe, expect, it } from "bun:test";
import {
  formatCoins,
  formatLocalNgPhone,
  formatNairaCompact,
  formatPlayersOnline,
  ordinal,
  periodLabel,
  platformLabel,
  sumCoins,
  timeUntil,
} from "./format";

describe("format", () => {
  it("labels how many players are online", () => {
    expect(formatPlayersOnline(0)).toBe("Be the first in");
    expect(formatPlayersOnline(1)).toBe("1 player online");
    expect(formatPlayersOnline(12)).toBe("12 players online");
  });

  it("formats stored MSISDNs for the player", () => {
    expect(formatLocalNgPhone("2348031234567")).toBe("08031234567");
    expect(formatLocalNgPhone(null)).toBe("");
  });

  it("formats coin amounts with singular and thousands", () => {
    expect(formatCoins(1)).toBe("1 coin");
    expect(formatCoins(1200)).toBe("1,200 coins");
    expect(formatCoins(0)).toBe("0 coins");
  });

  it("labels daily and monthly prize periods", () => {
    expect(periodLabel("DAY", "2026-12-15")).toBe("Tue 15 Dec");
    expect(periodLabel("MONTH", "2026-12-01")).toBe("December 2026");
    expect(periodLabel("MONTH", "2027-01-01")).toBe("January 2027");
  });

  it("shortens naira prize amounts", () => {
    expect(formatNairaCompact(500)).toBe("₦500");
    expect(formatNairaCompact(5000)).toBe("₦5k");
    expect(formatNairaCompact(2500)).toBe("₦2.5k");
    expect(formatNairaCompact(100_000)).toBe("₦100k");
    expect(formatNairaCompact(1_500_000)).toBe("₦1.5m");
  });

  it("totals a prize table", () => {
    expect(sumCoins([5000, 3000, 2000])).toBe(10_000);
    expect(sumCoins([])).toBe(0);
  });

  it("labels mobile platforms", () => {
    expect(platformLabel("ANDROID")).toBe("Android");
    expect(platformLabel("IOS")).toBe("iOS");
    expect(platformLabel(null)).toBe("—");
  });

  it("builds ordinals including the teens", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 111].map(ordinal)).toEqual([
      "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "111th",
    ]);
  });

  it("counts down to the week end", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    expect(timeUntil("2026-12-20T23:00:00Z", now)).toBe("2d 13h");
    expect(timeUntil("2026-12-18T12:30:00Z", now)).toBe("2h 30m");
    expect(timeUntil("2026-12-18T10:20:00Z", now)).toBe("20m");
    expect(timeUntil("2026-12-18T09:00:00Z", now)).toBe("now");
  });
});
