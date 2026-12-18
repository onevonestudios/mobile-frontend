import { describe, expect, it } from "bun:test";
import { welcomePrizeFacts } from "./prizeCopy";

describe("welcomePrizeFacts", () => {
  it("uses the live number of daily winners, grand prize, and monthly pass days", () => {
    const facts = welcomePrizeFacts({
      dayPassCoins: 100,
      dailyPrizeCoins: [5000, 3000, 2000, 1000, 1000, 500, 500, 500, 500, 500],
      monthlyPrizeCoins: [100_000, 50_000, 25_000],
      monthlyMinPassDays: 20,
    });
    expect(facts.stats).toEqual([
      { value: "3", label: "Pts per win" },
      { value: "Top 10", label: "Win daily" },
      { value: "₦100k", label: "Grand prize" },
    ]);
    expect(facts.dailyWinners).toBe("The top 10 players each day win cash prizes.");
    expect(facts.monthlyQualify).toBe("Hold a pass on at least 20 days in the month to qualify.");
  });

  it("counts only places that pay", () => {
    const facts = welcomePrizeFacts({
      dayPassCoins: 100,
      dailyPrizeCoins: [700, 300, 0],
      monthlyPrizeCoins: [0],
      monthlyMinPassDays: 15,
    });
    expect(facts.stats[1].value).toBe("Top 2");
    expect(facts.stats[2].value).toBe("Big");
  });

  it("falls back to generic wording before the prize settings load", () => {
    const facts = welcomePrizeFacts(undefined);
    expect(facts.stats.map((s) => s.value)).toEqual(["3", "Top", "Big"]);
    expect(facts.dailyWinners).toBe("The top players each day win cash prizes.");
    expect(facts.monthlyQualify).toBe("Hold a pass on enough days in the month to qualify.");
  });
});
