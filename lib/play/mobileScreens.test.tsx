import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup as render } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AwardBadge, MatchAward, MatchBoard } from "@/components/match/MatchBoard";
import { ScoreInput } from "@/components/match/ScoreInput";
import { WelcomeGuide } from "@/components/play/FcMobileWelcomeDialog";
import { PrizePodium, Standings } from "@/components/play/Standings";
import { TopUpChoices, WalletBalance } from "@/components/play/WalletCards";
import type { Leaderboard, LeaderboardRow, MatchRoom } from "@/lib/api/types";
import { paymentNotice, validTopUp } from "./topUp";

function row(name: string, rank: number, points: number, qualified: boolean): LeaderboardRow {
  return {
    rank, userId: name, displayName: name, avatarUrl: null, platform: null, points, qualified,
    passDays: qualified ? 20 : 10, played: 3, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0,
  };
}

const board: Leaderboard = {
  kind: "MONTH", periodStart: "2026-12-01", endsAt: "2026-12-31T23:00:00Z",
  status: "OPEN", passDaysRequired: 20, qualifiedCount: 2, prizes: [1000, 500, 0], payouts: [],
  rows: [row("Ace", 1, 9, false), row("Kid", 2, 6, true), row("Jay", 3, 0, true)],
};

describe("Leaderboard", () => {
  it("shows only eligible positive scorers on the provisional podium and leaves unfilled places open", () => {
    const html = render(<PrizePodium board={board} />);
    expect(html).toContain("Provisional prize positions");
    expect(html).toContain("Kid");
    expect(html).not.toContain("Ace");
    expect(html).not.toContain("Jay");
    expect(html).toContain("Open");
    expect(html).not.toContain("3rd");
    expect(html).toContain("1,500");
  });

  it("still shows unqualified players, current user and progress in the rankings", () => {
    const html = render(<Standings board={board} userId="Ace" />);
    expect(html).toContain("Ace");
    expect(html).toContain("(you)");
    expect(html).toContain("10/20 days");
    expect(html).toContain("Jay");
  });

  it("uses final payouts rather than recomputing from current settings or qualification", () => {
    const closed = { ...board, status: "CLOSED" as const, payouts: [{ userId: "Ace", place: 1, coins: 830 }] };
    const html = render(<PrizePodium board={closed} />);
    expect(html).toContain("Final payouts");
    expect(html).toContain("Ace");
    expect(html).toContain("₦830");
    expect(html).not.toContain("Kid");
    expect(html).not.toContain("1,500");
  });

  it("distinguishes an empty period from a closed board without winners", () => {
    expect(render(<Standings board={{ ...board, rows: [] }} />)).toContain("No verified matches");
    expect(render(<PrizePodium board={{ ...board, status: "CLOSED" }} />)).toContain("No prizes were won");
  });
});

const room: MatchRoom = {
  id: "r1", roomCode: "ABCD", status: "COMPLETED", expiresAt: "2026-12-01T12:00:00Z",
  playerAJoinedAt: null, playerBJoinedAt: null, matchStartedAt: "2026-12-01T11:00:00Z", matchEndedAt: null,
  livePlayer1Score: 0, livePlayer2Score: 0, scoreAgreementStatus: "AGREED",
  player1ScoreConfirmedAt: null, player2ScoreConfirmedAt: null, disconnectReportedAt: null,
  forfeitType: "NONE", player2KitColor: "#dd3333",
  match: {
    id: "m1", player1Id: "a", player2Id: "b", status: "COMPLETED",
    player1: { id: "a", profile: { displayName: "Ace" } },
    player2: { id: "b", profile: { displayName: "Kid" } },
    result: { status: "CONFIRMED", player1Score: 1, player2Score: 3 },
  },
};

describe("Match room", () => {
  it("withholds the scoreboard while a result awaits review", () => {
    const ended = { ...room, matchEndedAt: "2026-12-01T11:12:00Z" };
    const html = render(<MatchBoard room={ended} userId="b" phase="under_review" />);
    expect(html).toContain(">FT<");
    expect(html).not.toContain("3 – 1");
  });

  it("shows VS before kickoff and the final score from player two’s perspective", () => {
    const waiting = { ...room, matchStartedAt: null, match: { ...room.match, result: null } };
    expect(render(<MatchBoard room={waiting} userId="b" phase="prematch" />)).toContain("VS");
    const html = render(<MatchBoard room={room} userId="b" phase="finished" />);
    expect(html).toContain("3 – 1");
    expect(html).toContain("#dd3333");
    expect(html.indexOf("Kid")).toBeLessThan(html.indexOf("Ace"));
  });

  it("does not announce a points award before receiving it from the server", () => {
    const html = render(
      <QueryClientProvider client={new QueryClient()}>
        <MatchAward room={room} userId="b" />
      </QueryClientProvider>,
    );
    expect(html).not.toContain("+3 points");
    expect(html).not.toContain("/play/cup.svg");
  });

  it("celebrates wins but not draws or losses", () => {
    const result = { matchId: "m1", day: "2026-12-01", opponent: "Ace", goalsFor: 3, goalsAgainst: 1, points: 3 };
    const win = render(<AwardBadge result={result} />);
    expect(win).toContain("/play/cup.svg");
    expect(win).toContain("+3 points");
    const draw = render(<AwardBadge result={{ ...result, goalsFor: 1, points: 1 }} />);
    expect(draw).toContain("+1 point");
    expect(draw).not.toContain("/play/cup.svg");
    const loss = render(<AwardBadge result={{ ...result, goalsFor: 0, points: 0 }} />);
    expect(loss).toContain("0 points");
    expect(loss).not.toContain("/play/cup.svg");
  });

  it("disables score controls at the lower and upper bounds", () => {
    const html = render(<ScoreInput opponentName="Ace" mine={0} theirs={99} onChange={() => {}} />);
    expect(html).toMatch(/<button (?=[^>]*disabled)(?=[^>]*aria-label="Decrease You")/);
    expect(html).toMatch(/<button (?=[^>]*disabled)(?=[^>]*aria-label="Increase Ace")/);
  });
});

describe("Wallet and welcome", () => {
  it("renders the actual balance and pass state, independent of preset choice", () => {
    expect(render(<WalletBalance coins={315} price={120} active={false} />)).toContain("120 coins");
    const html = render(<WalletBalance coins={315} price={120} active />);
    expect(html).toContain("315");
    expect(html).toContain("active until midnight");
    const choices = render(<TopUpChoices amount="1000" onChange={() => {}} />);
    expect(choices.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(choices).toContain("₦1,000");
    expect(render(<TopUpChoices amount="700" onChange={() => {}} />)).not.toContain('aria-pressed="true"');
  });

  it("rejects invalid amounts and does not report pending payments as credited", () => {
    expect([100, 500, 1000].every(validTopUp)).toBe(true);
    expect([0, -100, 50, 150, NaN, Infinity, 100.5].some(validTopUp)).toBe(false);
    expect(paymentNotice("succeeded")).toContain("Payment received");
    expect(paymentNotice("processing")).toContain("once confirmed");
    expect(paymentNotice("requires_action")).toBeNull();
    expect(paymentNotice("canceled")).toBeNull();
  });

  it("uses live settings for welcome tiles and keeps instructions available while loading", () => {
    expect(render(<WelcomeGuide />)).toContain("Find Match");
    const html = render(<WelcomeGuide pricing={{
      dayPassCoins: 100, dailyPrizeCoins: [300, 200], monthlyPrizeCoins: [50000], monthlyMinPassDays: 12,
    }} />);
    expect(html).toContain("Top 2");
    expect(html).toContain("₦50k");
    expect(html).toContain("at least 12 days");
    expect(html).toContain("One player must go live");
    expect(html).toContain("recorded for AI score verification");
  });
});
