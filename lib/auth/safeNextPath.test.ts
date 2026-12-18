import { describe, expect, it } from "bun:test";
import { safeNextPath } from "./safeNextPath";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/match/ABC123")).toBe("/match/ABC123");
    expect(safeNextPath("/leaderboard?week=2026-12-14")).toBe("/leaderboard?week=2026-12-14");
  });

  it("rejects external and protocol-relative targets", () => {
    expect(safeNextPath("https://evil.example")).toBe("/play");
    expect(safeNextPath("//evil.example")).toBe("/play");
    expect(safeNextPath("/\\evil.example")).toBe("/play");
    expect(safeNextPath(null)).toBe("/play");
    expect(safeNextPath("", "/profile")).toBe("/profile");
  });
});
