import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MobileNav } from "@/components/layout/AppShell";
import { CompetitionCards, DailyPrize, MatchList } from "@/components/play/PlayDashboard";
import type { FcMobileStatus } from "@/lib/api/types";

const empty = { points: 0, played: 0, wins: 0, draws: 0, losses: 0 };
const status: FcMobileStatus = {
  phone: null,
  displayName: null,
  profile: null,
  streamLinked: false,
  hasDayPass: false,
  playersOnline: 0,
  balanceCoins: 0,
  today: "2026-12-17",
  dayEndsAt: "2026-12-17T23:00:00Z",
  monthStart: "2026-12-01",
  monthEndsAt: "2026-12-31T23:00:00Z",
  prices: { dayPassCoins: 100 },
  prizes: { daily: [7000, 3500, 0], monthly: [100000, 50000] },
  day: empty,
  month: { ...empty, passDays: 0, passDaysRequired: 20, qualified: false },
};

describe("Play dashboard", () => {
  it("shows the live pool and counts only paying positions", () => {
    const html = renderToStaticMarkup(<DailyPrize status={status} />);
    expect(html).toContain("10,500");
    expect(html).toContain("Shared by the top 2");
    expect(html).toContain('href="/leaderboard"');
  });

  it("never promises prizes when every place pays zero", () => {
    const noPrizes = { ...status, prizes: { daily: [0], monthly: [] } };
    const html = renderToStaticMarkup(<DailyPrize status={noPrizes} />);
    expect(html).toContain("No prizes today");
    expect(html).not.toContain("Winner takes all");
  });

  it("does not show a stale rank or an invalid win percentage before a match", () => {
    const html = renderToStaticMarkup(<CompetitionCards status={status} rank={3} />);
    expect(html).toContain("Unranked");
    expect(html).not.toContain("#3");
    expect(html).not.toContain("NaN");
    expect(html).toContain("0/20 pass days");
  });

  it("uses the daily win rate, monthly qualification and first prize, not the monthly sum", () => {
    const player = {
      ...status,
      day: { ...empty, played: 3, wins: 2, draws: 1, points: 7 },
      month: { ...status.month, passDays: 21, qualified: true },
    };
    const html = renderToStaticMarkup(<CompetitionCards status={player} rank={12} />);
    expect(html).toContain("#12");
    expect(html).toContain("67%");
    expect(html).toContain("Qualified · 21 days");
    expect(html).toContain("100,000");
    expect(html).not.toContain("150,000");
  });

  it("shows no invented matches and labels wins, draws and losses in player order", () => {
    const today = status.today;
    expect(renderToStaticMarkup(<MatchList matches={[]} today={today} />)).toContain("first verified match");
    const html = renderToStaticMarkup(<MatchList today={today} matches={[
      { matchId: "1", day: today, opponent: "Ace", goalsFor: 2, goalsAgainst: 1, points: 3 },
      { matchId: "2", day: today, opponent: "Bob", goalsFor: 0, goalsAgainst: 0, points: 1 },
      { matchId: "3", day: "2026-12-16", opponent: "Kay", goalsFor: 0, goalsAgainst: 3, points: 0 },
    ]} />);
    expect(html).toContain("Win · Today");
    expect(html).toContain("2 – 1");
    expect(html).toContain("+3 pts");
    expect(html).toContain("Draw · Today");
    expect(html).toContain("+1 pt");
    expect(html).toContain("Loss · Wed 16 Dec");
    expect(html).toContain("0 pts");
  });
});

describe("Floating navigation", () => {
  it("keeps Play selected in a match and exposes wallet and profile for members", () => {
    const html = renderToStaticMarkup(<MobileNav pathname="/match/6KDTCJ" signedIn />);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/<a (?=[^>]*href="\/play")(?=[^>]*aria-current="page")/);
    expect(html).toContain("bg-play-active ring-2 ring-play-outline");
    expect(html).toContain('href="/wallet"');
    expect(html).toContain('href="/profile"');
    expect(html).not.toContain('href="/login"');
  });

  it("offers login and registration instead of private tabs for guests", () => {
    const html = renderToStaticMarkup(<MobileNav pathname="/leaderboard" signedIn={false} />);
    expect(html).toContain('href="/login"');
    expect(html).toContain('href="/register"');
    expect(html).not.toContain('href="/wallet"');
    expect(html).toMatch(/<a (?=[^>]*href="\/leaderboard")(?=[^>]*aria-current="page")/);
    expect(html).toContain("bg-play-lilac");
    expect(html).not.toContain("ring-play-outline");
  });
});
