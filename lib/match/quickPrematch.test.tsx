import { describe, expect, it } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { copyMatchId, QuickPrematch } from "@/components/match/QuickPrematch";
import type { MatchRoom, MobileLobby, StreamGate } from "@/lib/api/types";
import { STATUS_KEY } from "@/lib/play/queryKeys";
import { playDestination, shouldAutoJoin } from "@/lib/play/playSteps";
import { linkedChannels, parseInvite, readyDefaults } from "./quickPrematch";

const room = {
  roomCode: "ROOM", verificationCode: "STREAM",
  match: {
    player1Id: "a", player2Id: "b",
    player1: { id: "a", profile: { displayName: "Alice" } },
    player2: { id: "b", profile: { displayName: "Bob" } },
  },
} as MatchRoom;
const idle = { activated: false, platform: null, isLive: false };
const gate = { player1: idle, player2: idle, verificationCode: "STREAM" } as StreamGate;
const empty: MobileLobby = {
  revision: 0, hostId: null, code: null, url: null, confirmedPlayer1: false, confirmedPlayer2: false, expiresAt: null,
};
const claim = { ...empty, revision: 1, hostId: "a", takeoverInSeconds: 60 };
const url = "https://s.fcm.ea.com/ABC?token=z%2B";
const shared = { ...claim, revision: 2, url };

function render(state: MobileLobby, userId = "a", stream = gate, failed = false, match = room) {
  const client = new QueryClient();
  client.setQueryData(STATUS_KEY, { profile: { inGameName: "MyIGN" } });
  client.setQueryData(["mobile-lobby", room.roomCode, userId], state);
  client.setQueryData(["stream-channels", userId], ["TWITCH"]);
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <QuickPrematch room={match} gate={stream} gateFailed={failed} userId={userId} />
    </QueryClientProvider>,
  );
  client.clear();
  return html;
}

describe("quick prize prematch", () => {
  it("resumes an active room, but never redirects a pending report even with a matching queue row", () => {
    const matched = { state: "MATCHED", matchId: "m", roomCode: "ROOM", matchStatus: "ROOM_ACTIVE",
      opponent: { id: "b", displayName: "Bob" } } as const;
    expect(playDestination(matched).active).toBe("ROOM");
    expect(playDestination({ state: "IDLE" }, { roomCode: "ROOM", status: "ACTIVE" }).active).toBe("ROOM");
    expect(playDestination(matched, { roomCode: "ROOM", status: "PENDING" }))
      .toEqual({ active: null, matched: null, pending: "ROOM" });
    expect(playDestination({ ...matched, roomCode: null }).matched?.matchId).toBe("m");
  });

  it("acknowledges only visible, unjoined participants on the new flow", () => {
    const active = { ...room, mobileMatchdayV2: true };
    expect(shouldAutoJoin(active, "a", true)).toBeTrue();
    expect(shouldAutoJoin(active, "b", true)).toBeTrue();
    expect(shouldAutoJoin(active, "a", false)).toBeFalse();
    expect(shouldAutoJoin(active, "c", true)).toBeFalse();
    expect(shouldAutoJoin(room, "a", true)).toBeFalse();
    expect(shouldAutoJoin({ ...active, playerBJoinedAt: "now" }, "b", true)).toBeFalse();
    expect(shouldAutoJoin({ ...active, status: "EXPIRED" }, "a", true)).toBeFalse();
  });

  it("handles rejected clipboard permission without changing the selectable ID", async () => {
    expect(await copyMatchId("001", async () => { throw new Error("Permission denied"); })).toBeFalse();
    expect(render({ ...shared, url: null, code: "001" }, "b")).toContain(">001</strong>");
  });

  it("preserves original EA links and leading zeros, rejecting unsafe or unrelated codes", () => {
    expect(parseInvite(` ${url} `, "ROOM")).toEqual({ url });
    expect(parseInvite(" 001-a ", "ROOM")).toEqual({ code: "001-a" });
    for (const data of ["room", "Stream", "", "https://example.com/x", "s.fcm.ea.com/x", "abc\nxyz", "http://s.fcm.ea.com/abc"]) {
      expect(parseInvite(data, "ROOM", "STREAM")).toBeNull();
    }
  });

  it("allows either player to host, edit the saved IGN and stream without waiting", () => {
    for (const id of ["a", "b"]) {
      const html = render(empty, id);
      for (const text of ["MyIGN", "Edit IGN", "I’ll host", "I’ll stream", "Use my Twitch", "Link YouTube", "off stream"]) {
        expect(html).toContain(text);
      }
      expect(html).not.toContain("Use my YouTube");
      expect(html).not.toContain("Copy stream code");
      expect(html).not.toContain("Retry stream check");
      expect(html).not.toContain("Confirm IGN");
      expect(html).not.toContain("Ready to play");
    }
  });

  it("keeps one field private to the host and respects server takeover timing", () => {
    const host = render(claim);
    expect(host.match(/<input /g)).toHaveLength(1);
    expect(host).toContain("Share private invite");
    expect(host).toContain("Give up hosting");
    const guest = render(claim, "b");
    expect(guest).not.toContain("Share private invite");
    expect(guest).toContain("take over in 60s");
    expect(guest).not.toContain("Take over hosting");
    expect(render({ ...claim, takeoverInSeconds: 0 }, "b")).toContain("Take over hosting");
    expect(render({ ...shared, takeoverInSeconds: 0 }, "b")).not.toContain("Take over hosting");
  });

  it("offers the original link or a selectable ID and combines readiness without a start button", () => {
    const guest = render(shared, "b");
    expect(guest).toContain(`href="${url}"`);
    expect(guest).not.toContain("Replace invite");
    expect(render(shared)).toContain("Replace invite");
    const code = render({ ...shared, url: null, code: "001-ABC" }, "b");
    expect(code).toContain("select-all");
    expect(code).toContain("Copy Match ID");
    for (const html of [guest, code, render(shared)]) {
      expect(html).toContain("EA’s download page");
      expect(html).toContain("Ready to play");
      expect(html).toContain("kicks off automatically");
      expect(html).not.toContain(">Start");
    }
    const ready = render({ ...shared, confirmedPlayer1: true }, "a", gate, false,
      { ...room, player1Side: "AWAY", player1KitColor: "#1565C0" });
    expect(ready).toContain("adjust if needed");
    expect(ready).toContain("Kit · Blue");
    expect(ready).not.toContain("Ready to play");
  });

  it("suggests complementary sides and kits and ignores invalid or conflicting preferences", () => {
    expect(readyDefaults(true)).toEqual({ side: "HOME", kitColor: "#FFFFFF" });
    expect(readyDefaults(false)).toEqual({ side: "AWAY", kitColor: "#1A1A1A" });
    expect(readyDefaults(true, "HOME", "#FFFFFF", "#1565c0")).toEqual({ side: "AWAY", kitColor: "#1565C0" });
    expect(readyDefaults(false, "AWAY", "#ffffff", "#FFFFFF").kitColor).toBe("#1A1A1A");
    expect(readyDefaults(false, null, null, "invalid").kitColor).toBe("#1A1A1A");
  });

  it("offers only linked channels, suppresses the prompt after verification and distinguishes errors", () => {
    expect(linkedChannels({ id: "a", role: "USER", email: "", oauthAccounts: [
      { provider: "youtube" }, { provider: "DISCORD" }, { provider: "YOUTUBE" },
    ] })).toEqual(["YOUTUBE"]);
    const live = { ...gate, atLeastOneLive: true, player1: { ...idle, activated: true, isLive: true } };
    expect(render(empty, "b", live)).toContain("opponent’s stream is verified live");
    expect(render(empty, "b", live)).not.toContain("Use my Twitch");
    expect(render(empty, "b", live)).not.toContain("I’ll stream");
    expect(render(empty, "a", live)).toContain("Your stream is verified live");
    expect(render(empty, "a", live, true)).toContain("Stream status unavailable");
    expect(render(empty, "b", { ...gate, providerError: true })).toContain("provider unavailable");
    const offline = { ...gate, atLeastOneActivated: true, player1: { ...idle, activated: true, platform: "TWITCH" } };
    expect(render(shared, "a", offline)).toContain("Reconnect Twitch");
    expect(render(shared, "b", offline)).toContain("Opponent’s stream is offline");
    expect(render(shared, "a", { ...gate, streamSetupExpired: true })).not.toContain("Ready to play");
  });
});
