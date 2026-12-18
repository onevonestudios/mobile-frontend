"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Trophy } from "lucide-react";
import type { Leaderboard } from "@/lib/api/types";
import { ordinal, periodLabel, platformLabel, sumCoins, timeUntil } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Counter, PlayArt, spring } from "./PlayMotion";

/** Projections skip ineligible players. A settled board must always show the recorded payouts. */
function prizePlaces(board: Leaderboard) {
  const names = new Map(board.rows.map((row) => [row.userId, row.displayName || "Player"]));
  if (board.status === "CLOSED") {
    return [...board.payouts].sort((a, b) => a.place - b.place).map((payout) => ({
      ...payout, name: names.get(payout.userId) ?? "Player",
    }));
  }
  const eligible = board.rows.filter((row) => row.qualified && row.points > 0);
  return board.prizes.map((coins, index) => ({
    coins, place: index + 1, userId: eligible[index]?.userId,
    name: eligible[index] ? eligible[index].displayName || "Player" : "Open",
  })).filter(({ coins }) => coins > 0);
}

export function PrizePodium({ board }: { board: Leaderboard }) {
  const reduced = useReducedMotion();
  const monthly = board.kind === "MONTH";
  const final = board.status === "CLOSED";
  const places = prizePlaces(board);
  const ended = timeUntil(board.endsAt);
  const label = final ? "Final payouts" : ended === "now" ? "Awaiting results" : "Prize pool";
  return (
    <section className={cn("overflow-hidden rounded-play p-4", monthly ? "bg-play-peach" : "bg-play-mint")}>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold">{periodLabel(board.kind, board.periodStart)} · {label}</h2>
          <p className="my-1 break-words text-[clamp(1.4rem,7vw,2rem)] font-bold leading-tight tracking-tight">
            ₦<Counter value={sumCoins(places.map(({ coins }) => coins))} />
          </p>
          <p className="text-xs">
            {board.qualifiedCount} qualified{!final && ended !== "now" && ` · ${ended} left`}
          </p>
        </div>
        <PlayArt name={monthly ? "crown" : "cup"} className="w-[29%] max-w-28 shrink-0" />
      </div>
      {places.length === 0 ? (
        <p className="mt-4 text-sm">{final ? "No prizes were won." : "No prizes set for this period."}</p>
      ) : (
        <>
          <ol aria-label={final ? "Prize winners" : "Provisional prize positions"} className="mt-4 flex items-end justify-center gap-1.5">
            {places.slice(0, 3).map(({ place, name, coins, userId }) => (
              <motion.li
                key={userId ?? `open-${place}`} layout={reduced ? false : "position"}
                initial={reduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: place === 1 ? 0.1 : 0 }}
                className={cn(
                  "min-w-0 flex-1 rounded-2xl bg-white/55 px-1 py-3 text-center",
                  place === 1 && "order-2 bg-play-gold pt-5",
                  place === 2 && "order-1 pt-4",
                  place === 3 && "order-3",
                )}
              >
                <p className="text-[11px] font-semibold">{ordinal(place)}</p>
                <p className="my-1 truncate text-xs font-semibold" title={name}>{name}</p>
                <p className="break-words text-[clamp(0.68rem,3vw,0.875rem)] font-bold tracking-tight">₦{coins.toLocaleString("en-NG")}</p>
              </motion.li>
            ))}
          </ol>
          {places.length > 3 && (
            <details className="mt-2 text-xs">
              <summary className="cursor-pointer py-2 font-semibold">See all {places.length} prize places</summary>
              {places.map(({ place, name, coins }) => (
                <div key={place} className="flex gap-3 border-t border-black/10 py-2">
                  <span>{ordinal(place)}</span>
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <strong>₦{coins.toLocaleString("en-NG")}</strong>
                </div>
              ))}
            </details>
          )}
          {!final && (
            <p className="mt-2 text-xs leading-relaxed">
              Provisional places. Score points and {monthly
                ? `hold a pass on ${board.passDaysRequired} days this month to qualify.`
                : "hold today’s pass to qualify."}
            </p>
          )}
        </>
      )}
    </section>
  );
}

export function Standings({ board, userId }: { board: Leaderboard; userId?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={spring} className="space-y-5"
    >
      <PrizePodium board={board} />
      <div>
        <h2 className="text-lg font-bold tracking-tight">Player rankings</h2>
        {board.rows.length === 0 ? (
          <p className="mt-2 text-sm text-play-muted">No verified matches for this period yet.</p>
        ) : (
          <>
            <p className="my-2 text-xs leading-relaxed text-play-muted">
              Ties: wins, goal difference, goals scored, then who got there first.
            </p>
            <ol className="divide-y divide-black/5 overflow-hidden rounded-[1.5rem] bg-white">
              {board.rows.map((row, i) => {
                const me = row.userId === userId;
                const gd = row.goalsFor - row.goalsAgainst;
                return (
                  <motion.li
                    key={row.userId} layout={reduced ? false : "position"}
                    initial={reduced || i >= 8 ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i < 8 ? i * 0.035 : 0, layout: spring }}
                    className={cn("flex items-center gap-2.5 px-3 py-3", me && "bg-play-blue")}
                  >
                    <span className={cn("grid min-h-9 min-w-9 place-items-center rounded-xl px-1 text-sm font-bold", row.rank <= 3 ? "bg-play-gold" : "bg-black/5")}>
                      {row.rank}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 text-sm font-semibold">
                        <span className="truncate">{row.displayName || "Player"}</span>
                        {me && <span className="text-xs">(you)</span>}
                        {row.qualified && <Trophy className="size-3.5 shrink-0" aria-label="Qualified" />}
                      </div>
                      <p className="mt-0.5 text-[11px] text-play-muted">
                        {platformLabel(row.platform)} · {row.wins}W {row.draws}D {row.losses}L · GD {gd >= 0 ? "+" : ""}{gd}
                      </p>
                      {row.passDays !== null && board.passDaysRequired && (
                        <div className="mt-1 flex items-center gap-2 text-[11px]">
                          <div className="h-1.5 max-w-20 flex-1 overflow-hidden rounded-full bg-black/10">
                            <motion.div initial={false} animate={{ scaleX: Math.min(1, row.passDays / board.passDaysRequired) }}
                              transition={spring} className="h-full origin-left rounded-full bg-play-progress" />
                          </div>
                          {row.passDays}/{board.passDaysRequired} days
                        </div>
                      )}
                    </div>
                    <span className="text-sm font-bold"><Counter value={row.points} /> pts</span>
                  </motion.li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </motion.div>
  );
}
