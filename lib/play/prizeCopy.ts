import type { FcMobilePricing } from "@/lib/api/types";
import { formatNairaCompact } from "@/lib/format";

/** Headline numbers from the live prize settings; generic wording until they load. */
export function welcomePrizeFacts(pricing: FcMobilePricing | undefined) {
  const dailyPlaces = pricing?.dailyPrizeCoins.filter((coins) => coins > 0).length ?? 0;
  const grandPrize = pricing?.monthlyPrizeCoins[0] ?? 0;
  return {
    stats: [
      { value: "3", label: "Pts per win" },
      { value: dailyPlaces > 0 ? `Top ${dailyPlaces}` : "Top", label: "Win daily" },
      { value: grandPrize > 0 ? formatNairaCompact(grandPrize) : "Big", label: "Grand prize" },
    ],
    dailyWinners: dailyPlaces > 0 ? `The top ${dailyPlaces} players each day win cash prizes.` : "The top players each day win cash prizes.",
    monthlyQualify: pricing
      ? `Hold a pass on at least ${pricing.monthlyMinPassDays} days in the month to qualify.`
      : "Hold a pass on enough days in the month to qualify.",
  };
}
