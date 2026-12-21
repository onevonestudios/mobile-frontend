import type { FcMobileStatus, MatchRoom, QueueState, RoomResume, StreamGate } from "@/lib/api/types";

export function playDestination(queue?: QueueState, resume?: RoomResume) {
  const pending = resume?.status === "PENDING" ? resume.roomCode : null;
  const matched = queue?.state === "MATCHED" && (!pending || queue.roomCode !== pending) ? queue : null;
  const active = matched?.roomCode ?? (resume?.status === "ACTIVE" ? resume.roomCode : null);
  return { active, pending, matched };
}

export function shouldAutoJoin(room: MatchRoom, userId: string, visible: boolean) {
  return visible && !!room.mobileMatchdayV2 &&
    (room.match.player1Id === userId || room.match.player2Id === userId) &&
    roomPhase(room, null, userId) === "join";
}

/** Streaming is checked in the match room, never before pairing. */
export type PlayStep = "phone" | "profile" | "pass" | "ready";

export function nextPlayStep(status: FcMobileStatus): PlayStep {
  if (!status.phone?.trim()) return "phone";
  if (!status.profile) return "profile";
  if (!status.hasDayPass) return "pass";
  return "ready";
}

export function canAfford(balanceCoins: number, priceCoins: number): boolean {
  return balanceCoins >= priceCoins;
}

/** Progress toward the monthly grand prize, which needs a pass on enough days in the month. */
export function monthlyQualification(month: FcMobileStatus["month"]): {
  percent: number;
  daysToGo: number;
  label: string;
} {
  const required = Math.max(1, month.passDaysRequired);
  const daysToGo = Math.max(0, required - month.passDays);
  return {
    percent: Math.min(100, Math.round((month.passDays / required) * 100)),
    daysToGo,
    label:
      daysToGo === 0
        ? "Qualified for the grand prize"
        : `${daysToGo} more pass ${daysToGo === 1 ? "day" : "days"} to qualify`,
  };
}

export type RoomPhase =
  | "join"
  | "waiting_opponent"
  | "prematch"
  | "in_play"
  | "confirm_score"
  | "awaiting_opponent_confirm"
  | "under_review"
  | "finished"
  | "cancelled"
  | "expired";

/** Cancel is allowed until kickoff. After that the match must be played out. */
export function canCancelUnstarted(phase: RoomPhase): boolean {
  return phase === "join" || phase === "waiting_opponent" || phase === "prematch";
}

const UNSTARTED_CANCEL_FORFEITS = new Set([
  "OPPONENT_NO_SHOW",
  "MUTUAL_NO_SHOW",
  "MUTUAL_KICKOFF_DEADLINE",
]);

/** Pre-kickoff forfeit from Cancel match (or the same no-show types). */
export function isUnstartedCancel(room: MatchRoom): boolean {
  if (room.matchStartedAt) return false;
  if (room.match.result?.status === "FORFEIT") return true;
  return UNSTARTED_CANCEL_FORFEITS.has(room.forfeitType);
}

/** Single source of truth for which panel the match room shows to this player. */
export function roomPhase(room: MatchRoom, _gate: StreamGate | null, userId: string): RoomPhase {
  const isP1 = room.match.player1Id === userId;
  const meJoined = isP1 ? room.playerAJoinedAt : room.playerBJoinedAt;
  const opponentJoined = isP1 ? room.playerBJoinedAt : room.playerAJoinedAt;
  const myConfirmAt = isP1 ? room.player1ScoreConfirmedAt : room.player2ScoreConfirmedAt;

  const resultStatus = room.match.result?.status;
  if (isUnstartedCancel(room)) return "cancelled";
  if (room.match.status === "COMPLETED" || resultStatus === "CONFIRMED" || resultStatus === "FORFEIT" || resultStatus === "ADMIN_OVERRIDE") {
    return "finished";
  }
  if (room.matchEndedAt) {
    if (room.scoreAgreementStatus === "AGREED" || room.scoreAgreementStatus === "DISPUTED") return "under_review";
    if (room.scoreAgreementStatus !== "PENDING" && room.match.status === "PENDING_PROOF") return "under_review";
    return myConfirmAt ? "awaiting_opponent_confirm" : "confirm_score";
  }
  if (room.matchStartedAt) return "in_play";
  if (room.status === "EXPIRED") return "expired";
  if (!meJoined) return "join";
  if (!opponentJoined) return "waiting_opponent";
  return "prematch";
}

/** Final score from this player's point of view: [mine, theirs]. */
export function scoreFor(userId: string, room: MatchRoom, p1: number, p2: number): [number, number] {
  return room.match.player1Id === userId ? [p1, p2] : [p2, p1];
}

/** Inverse of {@link scoreFor}: the backend always wants player 1 / player 2 order. */
export function toPlayerOrder(userId: string, room: MatchRoom, mine: number, theirs: number): [number, number] {
  return room.match.player1Id === userId ? [mine, theirs] : [theirs, mine];
}

export function fcMobilePlayerName(player: MatchRoom["match"]["player1"]): string {
  return player.gamingPlatformLinks?.[0]?.platformId?.trim() || player.profile?.displayName || "Opponent";
}

export function presentationComplete(room: MatchRoom): boolean {
  return (
    room.player1Side != null &&
    room.player2Side != null &&
    Boolean(room.player1KitColor?.trim()) &&
    Boolean(room.player2KitColor?.trim())
  );
}

/** Activation alone is insufficient; mobile has no additional stability delay. */
export function streamStepComplete(gate: StreamGate | null): boolean {
  return gate?.atLeastOneLive === true;
}

export function canKickoffPrematch(opts: {
  gametagConfirmed: boolean;
  lobbyReady: boolean;
  streamReady: boolean;
  presentationReady: boolean;
}): boolean {
  return opts.gametagConfirmed && opts.lobbyReady && opts.streamReady && opts.presentationReady;
}

/** Empty until the player saves an FC Mobile profile — never the signup placeholder. */
export function draftFcMobileName(status: Pick<FcMobileStatus, "profile">): string {
  return status.profile?.inGameName?.trim() ?? "";
}

export function validateFcMobileGametag(raw: string): string | null {
  const value = raw.trim();
  if (value.length < 2) return "In-game Username (IGN) must be at least 2 characters";
  if (value.length > 50) return "In-game Username (IGN) must be at most 50 characters";
  if (/\s/.test(value)) return "In-game Username (IGN) cannot contain spaces";
  return null;
}

export function savedFcMobileGametag(status: FcMobileStatus | undefined): string {
  return status?.profile?.inGameName?.trim() || status?.displayName?.trim() || "";
}

export type GametagDialogMode = "loading" | "add" | "confirm" | "edit";

/** A saved IGN only needs confirming; the editor opens when none exists or the player asks to change it. */
export function gametagDialogMode(status: FcMobileStatus | undefined, editRequested: boolean): GametagDialogMode {
  if (!status) return "loading";
  if (!savedFcMobileGametag(status)) return "add";
  return editRequested ? "edit" : "confirm";
}

/** Short kicker shown above the match-room action card. */
export function phaseKicker(phase: RoomPhase): string {
  switch (phase) {
    case "join":
      return "Matched";
    case "waiting_opponent":
      return "Waiting";
    case "prematch":
      return "Pre-match";
    case "in_play":
      return "Live";
    case "confirm_score":
    case "awaiting_opponent_confirm":
      return "Full time";
    case "under_review":
      return "Review";
    case "finished":
      return "Result";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Closed";
  }
}
