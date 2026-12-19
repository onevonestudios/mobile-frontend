import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MatchCodeStep } from "@/components/match/MatchCodeStep";
import { StreamStatus } from "@/components/match/PrematchChecklist";
import type { MobileLobby, StreamGate } from "@/lib/api/types";
import { fcLobby, validMatchCode, validMatchUrl } from "./fcLobby";
import { fcMobileStore } from "./fcMobileStore";

const empty: MobileLobby = {
  revision: 0, hostId: null, code: null, url: null, confirmedPlayer1: false, confirmedPlayer2: false, expiresAt: null,
};
const claimed = { ...empty, revision: 1, hostId: "b" };
const url = "https://s.fcm.ea.com/AbC/123?token=xyz%2B";
const invite = { ...claimed, revision: 2, code: "00Ab-3", url };
const view = (state: MobileLobby, userId = "a") => fcLobby(state, userId, userId === "a", "OV123", "TV123");

function step(state: MobileLobby, userId = "a", pending = false) {
  return renderToStaticMarkup(
    <MatchCodeStep lobby={view(state, userId)} roomCode="OV123"
      pending={pending} send={() => {}} copy={() => {}} />,
  );
}

describe("FC Mobile match codes", () => {
  it("distinguishes the in-game code from the room and streaming codes", () => {
    for (const invalid of [" ", "ov123", "TV123", "a\nb", url, "x".repeat(129)]) {
      expect(validMatchCode(invalid, "OV123", "TV123")).toBe(false);
    }
    expect(validMatchCode(" 00Ab-3 ", "OV123")).toBe(true);
  });

  it("shows takeover only to the waiting opponent after the server grace period", () => {
    const waiting = step({ ...claimed, takeoverInSeconds: 12 });
    expect(waiting).toContain("take over hosting in 12s");
    expect(waiting).not.toContain("Take over hosting");
    const available = { ...claimed, takeoverInSeconds: 0 };
    expect(step(available)).toContain("Take over hosting");
    expect(step(available, "b")).not.toContain("Take over hosting");
    expect(step({ ...invite, takeoverInSeconds: 0 })).not.toContain("Take over hosting");
  });

  it("lets either player claim but only the host share, replace or release", () => {
    for (const id of ["a", "b"]) expect(step(empty, id)).toContain("I’ll host");
    expect(step(claimed, "b")).toContain("Share private invite");
    expect(step(claimed)).toContain("Waiting for their invite");
    expect(step(claimed)).not.toContain("<form");
    expect(step(invite, "b")).toContain("Replace invite");
    expect(step(invite, "b")).toContain("Give up hosting");
    expect(step(invite)).not.toContain("Give up hosting");
    expect(step(invite, "a", true)).toContain('aria-busy="true"');
  });

  it("preserves the original EA invite and supports code, link or both", () => {
    expect(step(invite)).toContain(`href="${url}"`);
    expect(step(invite)).toContain("noopener noreferrer");
    expect(step(invite)).toContain("Copy link");
    expect(step(invite)).toContain("Copy code");
    expect(step({ ...invite, url: null })).toContain("00Ab-3");
    expect(step({ ...invite, code: null })).toContain("Join in FC Mobile");
    expect(step(invite, "b")).not.toContain("Join in FC Mobile");
  });

  it("routes Android and Apple devices to the matching store and keeps desktop on EA", () => {
    expect(fcMobileStore("Mozilla/5.0 (Linux; Android 15)")).toBe("https://play.google.com/store/apps/details?id=com.ea.gp.fifamobile");
    for (const device of ["iPhone", "iPad", "Macintosh; Intel Mac OS X"]) {
      expect(fcMobileStore(device, 5)).toBe("https://apps.apple.com/app/id1094930513");
    }
    expect(fcMobileStore("Macintosh", 0)).toBe("https://fcmobile.sng.link/Dn1ol/fmnz");
  });

  it("offers exactly one launch button for both players throughout lobby setup", () => {
    for (const state of [empty, claimed, invite, { ...invite, url: null }, { ...invite, confirmedPlayer1: true, confirmedPlayer2: true }]) {
      for (const player of ["a", "b"]) {
        expect(step(state, player).match(/Open FC Mobile/g)).toHaveLength(1);
      }
    }
  });

  it("keeps a separate launch link alongside a valid invitation", () => {
    const store = 'href="https://fcmobile.sng.link/Dn1ol/fmnz"';
    for (const html of [step(claimed, "b"), step({ ...invite, url: null })]) {
      expect(html).toContain(store);
      expect(html).toContain("Open FC Mobile");
      expect(html).toContain("Quick Match");
      expect(html).toContain("Open or Play");
      expect(html).not.toContain("Join in FC Mobile");
    }
    expect(step(invite)).toContain(store);
    expect(step(claimed)).toContain(store);
    expect(step({ ...invite, code: null })).toContain("ask the host for the Match ID");
  });

  it("never renders an invalid link even when returned by the server", () => {
    for (const bad of ["javascript:alert(1)", "http://s.fcm.ea.com/x", "https://s.fcm.ea.com.evil.example/x",
      "https://s.fcm.ea.com@evil.example/x", "https://s.fcm.ea.com:443/x", "https://s.fcm.ea.com/?token=123",
      "https://s.fcm.ea.com/%20", "https://s.fcm.ea.com/../", "https://s.fcm.ea.com/\\x", "https://s.fcm.ea.com/%"]) {
      expect(validMatchUrl(bad)).toBe(false);
      expect(step({ ...invite, url: bad }).match(/href="[^"]+"/g)).toEqual(['href="https://fcmobile.sng.link/Dn1ol/fmnz"']);
      expect(step({ ...invite, code: null, url: bad }).match(/href="[^"]+"/g)).toEqual(['href="https://fcmobile.sng.link/Dn1ol/fmnz"']);
    }
  });

  it("uses both confirmations on the current server invitation", () => {
    const one = { ...invite, confirmedPlayer1: true };
    expect(view(one).ready).toBe(false);
    expect(step(one)).toContain("Waiting for your opponent");
    expect(step(one, "b")).toContain("Your opponent confirmed");
    const both = { ...one, confirmedPlayer2: true };
    expect(step(both)).toContain("Both players confirmed");
    expect(view({ ...both, code: null, url: null }).ready).toBe(false);
    expect(view({ ...invite, revision: 3 })).toMatchObject({ revision: 3, ready: false });
  });

  it("identifies both players’ broadcasts, offline activation and failed verification", () => {
    const gate: StreamGate = {
      verificationCode: "TV123", bothActivated: true, atLeastOneActivated: true, atLeastOneLive: true,
      streamStable: false, streamSetupExpired: false, streamSetupDeadlineAt: null,
      player1: { activated: true, platform: "TWITCH", isLive: true },
      player2: { activated: true, platform: "YOUTUBE", isLive: false },
    };
    const status = (snapshot: StreamGate | null) => renderToStaticMarkup(
      <StreamStatus gate={snapshot} isP1={false} opponentName="Ace" />,
    );
    expect(status(gate)).toContain("Ace · Live on TWITCH");
    expect(status(gate)).toContain("You · YOUTUBE activated, not live");
    expect(status({ ...gate, atLeastOneLive: false })).toContain("No live stream detected");
    expect(status(null)).toContain("Retry");
  });
});
