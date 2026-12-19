import { describe, expect, it } from "bun:test";
import type { FcMobileStatus, MatchRoom, StreamGate } from "@/lib/api/types";
import {
  canAfford,
  canCancelUnstarted,
  canKickoffPrematch,
  draftFcMobileName,
  fcMobilePlayerName,
  gametagDialogMode,
  monthlyQualification,
  nextPlayStep,
  phaseKicker,
  presentationComplete,
  roomPhase,
  savedFcMobileGametag,
  scoreFor,
  streamStepComplete,
  toPlayerOrder,
  validateFcMobileGametag,
} from "./playSteps";

const status = (over: Partial<FcMobileStatus> = {}): FcMobileStatus => ({
  phone: "2348031234567",
  displayName: "Ace10",
  playersOnline: 4,
  profile: { platform: "ANDROID", inGameName: "Ace10" },
  streamLinked: true,
  hasDayPass: true,
  balanceCoins: 500,
  today: "2026-12-15",
  dayEndsAt: "2026-12-15T23:00:00.000Z",
  monthStart: "2026-12-01",
  monthEndsAt: "2026-12-31T23:00:00.000Z",
  prices: { dayPassCoins: 100 },
  prizes: { daily: [5000, 3000, 2000], monthly: [100000, 50000, 25000] },
  day: { points: 0, played: 0, wins: 0, draws: 0, losses: 0 },
  month: { points: 0, played: 0, wins: 0, draws: 0, losses: 0, passDays: 0, passDaysRequired: 20, qualified: false },
  ...over,
});

const room = (over: Partial<MatchRoom> = {}, match: Partial<MatchRoom["match"]> = {}): MatchRoom => ({
  id: "r1",
  roomCode: "ABC123",
  status: "WAITING",
  expiresAt: "2026-12-15T11:00:00Z",
  playerAJoinedAt: null,
  playerBJoinedAt: null,
  matchStartedAt: null,
  matchEndedAt: null,
  livePlayer1Score: 0,
  livePlayer2Score: 0,
  scoreAgreementStatus: "PENDING",
  player1ScoreConfirmedAt: null,
  player2ScoreConfirmedAt: null,
  disconnectReportedAt: null,
  forfeitType: "NONE",
  player1Side: null,
  player2Side: null,
  player1KitColor: null,
  player2KitColor: null,
  ...over,
  match: {
    id: "m1",
    player1Id: "p1",
    player2Id: "p2",
    status: "SCHEDULED",
    player1: { id: "p1", profile: { displayName: "One" }, gamingPlatformLinks: [{ platformId: "Ace10" }] },
    player2: { id: "p2", profile: { displayName: "Two" }, gamingPlatformLinks: [{ platformId: "Boss9" }] },
    result: null,
    ...match,
  },
});

const gate = (p1Activated: boolean, p2Activated: boolean, streamStable: boolean): StreamGate => ({
  verificationCode: "VERIFY",
  bothActivated: p1Activated && p2Activated,
  atLeastOneActivated: p1Activated || p2Activated,
  atLeastOneLive: streamStable,
  streamStable,
  streamSetupExpired: false,
  streamSetupDeadlineAt: null,
  player1: { activated: p1Activated, platform: p1Activated ? "TWITCH" : null, isLive: streamStable },
  player2: { activated: p2Activated, platform: p2Activated ? "YOUTUBE" : null, isLive: false },
});

describe("nextPlayStep", () => {
  it("asks for phone, then IGN, then today's pass without requiring a stream to queue", () => {
    expect(nextPlayStep(status({ phone: null, profile: null, streamLinked: false, hasDayPass: false }))).toBe("phone");
    expect(nextPlayStep(status({ phone: null, hasDayPass: false }))).toBe("phone");
    expect(nextPlayStep(status({ profile: null, streamLinked: false, hasDayPass: false }))).toBe("profile");
    expect(nextPlayStep(status({ streamLinked: false, hasDayPass: false }))).toBe("pass");
    expect(nextPlayStep(status({ hasDayPass: false }))).toBe("pass");
    expect(nextPlayStep(status({ streamLinked: false }))).toBe("ready");
    expect(nextPlayStep(status())).toBe("ready");
  });

  it("accepts a saved name without a device for the day pass and matchmaking", () => {
    const profile = { platform: null, inGameName: "Ace10" };
    expect(nextPlayStep(status({ profile, hasDayPass: false }))).toBe("pass");
    expect(nextPlayStep(status({ profile }))).toBe("ready");
    expect(draftFcMobileName(status({ profile }))).toBe("Ace10");
  });

  it("does not prefill a placeholder display name before the player saves a profile", () => {
    expect(draftFcMobileName(status({ profile: null, displayName: "ace4567" }))).toBe("");
    expect(draftFcMobileName(status())).toBe("Ace10");
  });

  it("still asks for today's pass when the player already qualifies for the month", () => {
    const month = { ...status().month, passDays: 20, qualified: true };
    expect(nextPlayStep(status({ hasDayPass: false, month }))).toBe("pass");
  });

  it("checks affordability at the exact price boundary", () => {
    expect(canAfford(100, 100)).toBe(true);
    expect(canAfford(99, 100)).toBe(false);
  });
});

describe("monthlyQualification", () => {
  const month = (passDays: number, passDaysRequired = 20) => ({
    ...status().month,
    passDays,
    passDaysRequired,
    qualified: passDays >= passDaysRequired,
  });

  it("counts the pass days still needed for the grand prize", () => {
    expect(monthlyQualification(month(0))).toEqual({ percent: 0, daysToGo: 20, label: "20 more pass days to qualify" });
    expect(monthlyQualification(month(19))).toEqual({ percent: 95, daysToGo: 1, label: "1 more pass day to qualify" });
  });

  it("caps progress at 100% once qualified", () => {
    expect(monthlyQualification(month(20))).toEqual({ percent: 100, daysToGo: 0, label: "Qualified for the grand prize" });
    expect(monthlyQualification(month(25))).toMatchObject({ percent: 100, daysToGo: 0 });
  });

  it("never divides by zero when the requirement is missing", () => {
    expect(monthlyQualification(month(0, 0))).toMatchObject({ percent: 0, daysToGo: 1 });
  });
});

describe("roomPhase", () => {
  const joined = { playerAJoinedAt: "t", playerBJoinedAt: "t" };

  it("opens the pre-match checklist once both players have joined", () => {
    expect(roomPhase(room(), null, "p1")).toBe("join");
    expect(roomPhase(room({ playerAJoinedAt: "t" }), null, "p1")).toBe("waiting_opponent");
    expect(roomPhase(room(joined), gate(false, false, false), "p1")).toBe("prematch");
    expect(roomPhase(room(joined), gate(true, false, true), "p1")).toBe("prematch");
  });

  it("uses the right side of the room for player 2", () => {
    expect(roomPhase(room({ playerAJoinedAt: "t" }), null, "p2")).toBe("join");
  });

  it("moves to score confirmation after the final whistle, then waits for the opponent", () => {
    const ended = { ...joined, matchStartedAt: "t", matchEndedAt: "t" };
    expect(roomPhase(room({ ...joined, matchStartedAt: "t" }), null, "p1")).toBe("in_play");
    expect(roomPhase(room(ended), null, "p1")).toBe("confirm_score");
    expect(roomPhase(room({ ...ended, player1ScoreConfirmedAt: "t" }), null, "p1")).toBe("awaiting_opponent_confirm");
    expect(roomPhase(room({ ...ended, scoreAgreementStatus: "DISPUTED" }), null, "p1")).toBe("under_review");
  });

  it("accepts the second sealed report while proof is pending and holds agreement for review", () => {
    const ended = room({ ...joined, matchStartedAt: "t", matchEndedAt: "t", player1ScoreConfirmedAt: "t", scoreAgreementStatus: "PENDING" });
    ended.match = { ...ended.match, status: "PENDING_PROOF" };
    expect(roomPhase(ended, null, "p1")).toBe("awaiting_opponent_confirm");
    expect(roomPhase(ended, null, "p2")).toBe("confirm_score");
    expect(roomPhase({ ...ended, scoreAgreementStatus: "AGREED" }, null, "p2")).toBe("under_review");
  });

  it("shows cancelled when the opponent ends an unstarted match", () => {
    expect(
      roomPhase(
        room(
          { forfeitType: "MUTUAL_KICKOFF_DEADLINE", status: "EXPIRED" },
          { status: "COMPLETED", result: { status: "FORFEIT", player1Score: 0, player2Score: 0 } },
        ),
        null,
        "p1",
      ),
    ).toBe("cancelled");
  });

  it("shows finished for confirmed, forfeited-after-kickoff, or overridden results and expired for dead rooms", () => {
    expect(
      roomPhase(
        room({ matchStartedAt: "t" }, { result: { status: "FORFEIT", player1Score: 3, player2Score: 0 } }),
        null,
        "p1",
      ),
    ).toBe("finished");
    expect(roomPhase(room({}, { status: "COMPLETED" }), null, "p1")).toBe("finished");
    expect(roomPhase(room({ status: "EXPIRED" }), null, "p1")).toBe("expired");
  });
});

describe("prematch helpers", () => {
  it("prefers the FC Mobile IGN over the platform display name", () => {
    expect(fcMobilePlayerName(room().match.player1)).toBe("Ace10");
    expect(fcMobilePlayerName({ id: "x", profile: { displayName: "Fallback" } })).toBe("Fallback");
  });

  it("requires both sides and both kits", () => {
    expect(presentationComplete(room())).toBe(false);
    expect(
      presentationComplete(
        room({ player1Side: "HOME", player2Side: "AWAY", player1KitColor: "#fff", player2KitColor: "#000" }),
      ),
    ).toBe(true);
  });

  it("requires a live stream, not activation, and never waits for stability", () => {
    expect(streamStepComplete(null)).toBe(false);
    expect(streamStepComplete(gate(false, false, false))).toBe(false);
    expect(streamStepComplete(gate(true, true, false))).toBe(false);
    expect(streamStepComplete({ ...gate(true, false, true), streamStable: false })).toBe(true);
    expect(streamStepComplete({ ...gate(true, false, true), atLeastOneLive: false })).toBe(false);
  });

  it("unlocks kickoff only when every prematch step is done", () => {
    const ready = { gametagConfirmed: true, lobbyReady: true, streamReady: true, presentationReady: true };
    expect(canKickoffPrematch(ready)).toBe(true);
    for (const step of Object.keys(ready)) {
      expect(canKickoffPrematch({ ...ready, [step]: false })).toBe(false);
    }
  });

  it("explains invalid usernames using the IGN label", () => {
    expect(validateFcMobileGametag("A")).toContain("In-game Username (IGN)");
    expect(validateFcMobileGametag("Ace 10")).toBe("In-game Username (IGN) cannot contain spaces");
    expect(validateFcMobileGametag("Ace10")).toBeNull();
    expect(validateFcMobileGametag("A".repeat(51))).toContain("In-game Username (IGN)");
  });
});

describe("gametagDialogMode", () => {
  it("asks a player with a saved IGN only to confirm it", () => {
    expect(gametagDialogMode(status(), false)).toBe("confirm");
  });

  it("opens the editor when the player chooses to change a saved IGN", () => {
    expect(gametagDialogMode(status(), true)).toBe("edit");
  });

  it("asks for an IGN when none is saved", () => {
    const none = status({ displayName: " ", profile: { platform: "ANDROID", inGameName: "" } });
    expect(gametagDialogMode(none, false)).toBe("add");
    expect(gametagDialogMode(none, true)).toBe("add");
  });

  it("waits for status before choosing a mode", () => {
    expect(gametagDialogMode(undefined, false)).toBe("loading");
  });
});

describe("savedFcMobileGametag", () => {
  it("prefers the saved IGN, falls back to display name, and trims", () => {
    expect(savedFcMobileGametag(status({ profile: { platform: "IOS", inGameName: " Ace10 " } }))).toBe("Ace10");
    expect(savedFcMobileGametag(status({ profile: null, displayName: "Kid" }))).toBe("Kid");
    expect(savedFcMobileGametag(undefined)).toBe("");
  });
});

describe("canCancelUnstarted", () => {
  it("allows cancel before kickoff and blocks it once the match is live", () => {
    expect(canCancelUnstarted("join")).toBe(true);
    expect(canCancelUnstarted("waiting_opponent")).toBe(true);
    expect(canCancelUnstarted("prematch")).toBe(true);
    expect(canCancelUnstarted("in_play")).toBe(false);
    expect(canCancelUnstarted("finished")).toBe(false);
  });
});

describe("phaseKicker", () => {
  it("labels pre-match, live, full-time, and closed phases", () => {
    expect(phaseKicker("cancelled")).toBe("Cancelled");
    expect(phaseKicker("prematch")).toBe("Pre-match");
    expect(phaseKicker("in_play")).toBe("Live");
    expect(phaseKicker("confirm_score")).toBe("Full time");
    expect(phaseKicker("expired")).toBe("Closed");
  });
});

describe("score orientation", () => {
  it("round-trips between my view and player order for both sides", () => {
    const r = room();
    expect(scoreFor("p2", r, 3, 1)).toEqual([1, 3]);
    expect(toPlayerOrder("p2", r, 1, 3)).toEqual([3, 1]);
    expect(toPlayerOrder("p1", r, 2, 0)).toEqual([2, 0]);
  });
});
