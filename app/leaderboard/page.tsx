"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { spring } from "@/components/play/PlayMotion";
import { Standings } from "@/components/play/Standings";
import { Skeleton } from "@/components/ui/skeleton";
import { fcMobileApi, periodQuery } from "@/lib/api/endpoints";
import type { PrizePeriodKind } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { periodLabel } from "@/lib/format";

const TABS = [
  { kind: "DAY", label: "Today" },
  { kind: "MONTH", label: "This month" },
] as const;

function LeaderboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduced = useReducedMotion();
  const kind = params.get("period") === "month" ? "MONTH" : "DAY";
  const date = params.get("date") || undefined;
  const board = useQuery({
    queryKey: ["leaderboard", kind, date ?? "current"],
    queryFn: () => fcMobileApi.leaderboard(kind, date),
    refetchInterval: 30_000,
  });
  const periods = useQuery({ queryKey: ["periods", kind], queryFn: () => fcMobileApi.periods(kind) });
  const selected = board.data?.periodStart ?? date;
  const dates = new Set(periods.data?.map((period) => period.periodStart));
  if (selected) dates.add(selected);

  const go = (nextKind: PrizePeriodKind, nextDate?: string) => {
    router.replace(`${pathname}?${periodQuery(nextKind, nextDate)}`, { scroll: false });
  };

  return (
    <div className="space-y-4 text-play-ink">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Leaderboard</h1>
        {(dates.size > 1 || date) && (
          <select
            aria-label={kind === "MONTH" ? "Month" : "Day"}
            className="h-11 rounded-full bg-white px-3 text-xs font-medium"
            value={date ? selected : ""}
            onChange={(e) => go(kind, e.target.value)}
          >
            <option value="">{kind === "MONTH" ? "This month" : "Today"}</option>
            {Array.from(dates).filter((start) => date || start !== selected).map((start) => (
              <option key={start} value={start}>{periodLabel(kind, start)}</option>
            ))}
          </select>
        )}
      </div>
      <div role="group" aria-label="Prize period" className="grid grid-cols-2 rounded-full bg-black/5 p-1">
        {TABS.map((tab) => (
          <button
            key={tab.kind} type="button" aria-pressed={kind === tab.kind}
            onClick={() => go(tab.kind)}
            className="relative isolate h-11 rounded-full text-sm font-semibold aria-pressed:text-white"
          >
            {kind === tab.kind && (
              <motion.span layoutId={reduced ? undefined : "rank-period"} transition={spring}
                className="absolute inset-0 -z-10 rounded-full bg-play-ink" />
            )}
            {tab.label}
          </button>
        ))}
      </div>
      {board.data ? (
        <Standings key={`${kind}:${board.data.periodStart}`} board={board.data} userId={user?.id} />
      ) : board.isError ? (
        <button type="button" onClick={() => void board.refetch()} className="py-3 text-sm underline">
          Couldn’t load the leaderboard. Retry
        </button>
      ) : <Skeleton className="h-80 w-full rounded-play" />}
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 rounded-play" />}>
      <LeaderboardScreen />
    </Suspense>
  );
}
