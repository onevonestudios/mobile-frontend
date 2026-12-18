"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronUp, Clock3 } from "lucide-react";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobileStatus, PrizePeriodKind, RecentMatch } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatPlayersOnline, ordinal, periodLabel, sumCoins, timeUntil } from "@/lib/format";
import { monthlyQualification } from "@/lib/play/playSteps";
import { recentMatchesKey } from "@/lib/play/queryKeys";
import { cn } from "@/lib/utils";
import { BalanceCounter, Counter, PlayArt, spring } from "./PlayMotion";

const number = new Intl.NumberFormat("en-NG");

export function DailyPrize({ status }: { status: FcMobileStatus }) {
  const { day, prizes } = status;
  const pool = sumCoins(prizes.daily);
  const places = prizes.daily.filter((amount) => amount > 0).length;
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      whileTap={reduced ? undefined : { scale: 0.985 }}
    >
      <Link href="/leaderboard" className="block rounded-play bg-play-mint px-5 pb-4 pt-3">
        <div className="flex min-h-[118px] items-center justify-between gap-1">
          <div className="min-w-0 py-2">
            <h1 className="text-sm font-semibold tracking-tight">Today’s prize pool</h1>
            <p className={cn("my-1 font-bold leading-tight tracking-[-0.05em]", pool > 99999999 ? "text-[clamp(1rem,5vw,1.4rem)]" : pool > 999999 ? "text-xl" : "text-[clamp(1.6rem,8.5vw,2.5rem)]")}>
              ₦<Counter value={pool} />
            </p>
            <p className="text-xs font-medium">
              {places === 0 ? "No prizes today" : places === 1 ? "Winner takes all" : `Shared by the top ${places}`}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/55 px-2.5 py-1 text-[11px] font-medium">
              <Clock3 className="size-3" /> Ends in {timeUntil(status.dayEndsAt)}
            </span>
          </div>
          <PlayArt name="cup" className="-mr-3 w-[45%] max-w-40 shrink-0" />
        </div>
        <dl className="mt-1 grid grid-cols-4 divide-x divide-black/10 border-t border-black/10 pt-3 text-center">
          {([
            ["Points", day.points], ["Wins", day.wins], ["Draws", day.draws], ["Losses", day.losses],
          ] as const).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-[11px] font-medium text-play-stat">{label}</dt>
              <dd className="text-xl font-bold tracking-tight"><Counter value={value} /></dd>
            </div>
          ))}
        </dl>
      </Link>
    </motion.div>
  );
}

function DailyRank({ status, rank }: { status: FcMobileStatus; rank?: number }) {
  const { played, wins } = status.day;
  const rate = played ? Math.round(100 * wins / played) : 0;
  const reduced = useReducedMotion();
  return (
    <>
      <span className="mt-1 block text-[clamp(1.125rem,6vw,1.5rem)] font-bold tracking-tight">
        {played ? (rank ? `#${number.format(rank)}` : "—") : "Unranked"}
      </span>
      <span className="mt-auto flex items-end justify-between gap-1 pt-2">
        <span className="text-[11px] font-medium">
          {played ? <><span className="block text-base font-bold">{rate}%</span>Win rate</> : "Play to rank"}
        </span>
        <svg aria-hidden viewBox="0 0 48 48" className="size-11 -rotate-90">
          <circle r="19" cx="24" cy="24" stroke="white" strokeOpacity=".65" strokeWidth="8" fill="none" />
          <motion.circle
            r="19" cx="24" cy="24" className="stroke-play-rank" strokeLinecap="round" strokeWidth="8" fill="none"
            initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: rate / 100 }}
            transition={{ duration: reduced ? 0 : 0.6, ease: "easeOut" }}
          />
        </svg>
      </span>
    </>
  );
}

function GrandPrize({ status }: { status: FcMobileStatus }) {
  const { month } = status;
  const amount = status.prizes.monthly[0] ?? 0;
  const { percent } = monthlyQualification(month);
  return (
    <>
      <span className={cn("mt-1 block font-bold tracking-tight", amount > 999999 ? "text-[clamp(0.875rem,4.4vw,1.125rem)]" : "text-[clamp(1.125rem,6vw,1.5rem)]")}>
        ₦<Counter value={amount} />
      </span>
      <span className="relative mt-auto flex items-end justify-between gap-1 pt-1 text-[11px] font-medium">
        <span><Counter value={month.points} /> pts this month</span>
        <Image src="/play/crown.svg" alt="" width={48} height={39} className="-mr-2 w-[32%] max-w-14 shrink-0" />
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/70">
        <motion.span
          className="block h-full origin-left rounded-full bg-play-progress"
          initial={false} animate={{ scaleX: percent / 100 }} transition={spring}
        />
      </span>
      <span className="mt-1 block text-[11px] font-medium">
        {month.qualified ? `Qualified · ${month.passDays} days` : `${month.passDays}/${month.passDaysRequired} pass days`}
      </span>
    </>
  );
}

export function CompetitionCards({ status, rank }: { status: FcMobileStatus; rank?: number }) {
  const [expanded, setExpanded] = useState<PrizePeriodKind | null>(null);
  const reduced = useReducedMotion();
  const { month, day } = status;
  return (
    <div className="grid grid-cols-2 gap-3">
      {(["DAY", "MONTH"] as const).map((kind) => {
        const daily = kind === "DAY";
        const open = expanded === kind;
        if (expanded && !open) return null;
        const prizes = daily ? status.prizes.daily : status.prizes.monthly;
        return (
          <motion.section
            key={kind} layout={!reduced}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...spring, delay: daily ? 0.05 : 0.09, layout: spring }}
            className={cn("rounded-[1.5rem]", daily ? "bg-play-blue" : "bg-play-peach", open && "col-span-2")}
          >
            <motion.button
              type="button" aria-expanded={open}
              layout={reduced ? false : "position"}
              className={cn("flex min-h-[150px] w-full flex-col rounded-[1.5rem] p-3.5 text-left", !open && "h-full")}
              onClick={() => setExpanded(open ? null : kind)}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              transition={spring}
            >
              <span className="flex w-full items-center justify-between gap-1 text-[13px] font-semibold tracking-tight">
                {daily ? "Daily rank" : "Grand prize"}
                {open ? <ChevronUp className="size-4" /> : <ArrowUpRight className="size-4" />}
              </span>
              <span className="flex w-full flex-1 flex-col">
                {daily ? <DailyRank status={status} rank={rank} /> : <GrandPrize status={status} />}
              </span>
            </motion.button>
            {open && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
                className="mx-4 border-t border-black/10 py-3 text-xs"
              >
                <p>{daily ? `${day.played} played today. Win 3 points, draw 1.` : monthlyQualification(month).label}</p>
                <ol className="mt-3 flex flex-wrap gap-2">
                  {prizes.slice(0, 3).map((amount, index) => amount > 0 && (
                    <motion.li
                      key={index} className="flex-1 rounded-2xl bg-white/50 p-2"
                      initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 + index * 0.04 }}
                    >
                      {ordinal(index + 1)}
                      <span className="mt-0.5 block font-bold">₦{number.format(amount)}</span>
                    </motion.li>
                  ))}
                </ol>
                <Link href={daily ? "/leaderboard" : "/leaderboard?period=month"} className="mt-1 flex min-h-11 items-center justify-between font-bold">
                  {daily ? "Daily leaderboard" : "Monthly leaderboard"} <ArrowRight className="size-4" />
                </Link>
              </motion.div>
            )}
          </motion.section>
        );
      })}
    </div>
  );
}

export function MatchList({ matches, today }: { matches: RecentMatch[]; today: string }) {
  if (!matches.length) {
    return <p className="py-3 text-sm text-play-muted">Your scores will appear here after your first verified match.</p>;
  }
  return (
    <ol className="divide-y divide-black/5">
      {matches.map(({ matchId, day, opponent, goalsFor, goalsAgainst, points }, index) => {
        const won = goalsFor > goalsAgainst;
        const draw = goalsFor === goalsAgainst;
        return (
          <motion.li key={matchId} layout="position" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }} className="flex items-center gap-3 py-3">
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl font-bold", won ? "bg-play-mint" : draw ? "bg-play-blue" : "bg-play-peach")}>
              {opponent.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{opponent}</p>
              <p className="text-xs text-play-muted">
                {won ? "Win" : draw ? "Draw" : "Loss"} · {day === today ? "Today" : periodLabel("DAY", day)}
              </p>
            </div>
            <span className="font-bold tabular-nums">{goalsFor} – {goalsAgainst}</span>
            <span className="w-14 text-right text-xs font-semibold">{points > 0 && "+"}{points} {points === 1 ? "pt" : "pts"}</span>
          </motion.li>
        );
      })}
    </ol>
  );
}

export function PlayDashboard({ status, children }: { status: FcMobileStatus; children: ReactNode }) {
  const { user } = useAuth();
  const history = useQuery({
    queryKey: recentMatchesKey(user?.id),
    queryFn: fcMobileApi.recentMatches,
    refetchOnMount: "always",
    refetchInterval: 30_000,
  });
  const board = useQuery({
    queryKey: ["leaderboard", "DAY", status.today],
    queryFn: () => fcMobileApi.leaderboard("DAY", status.today),
    enabled: status.day.played > 0,
    refetchInterval: 30_000,
    select: (data) => data.rows.find((row) => row.userId === user?.id)?.rank,
  });

  return (
    <LayoutGroup>
      <div className="space-y-3 text-play-ink">
        <DailyPrize status={status} />
        <CompetitionCards status={status} rank={board.data} />
        <motion.div layout="position" transition={spring}>
          {children}
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-medium text-play-muted">
            <span className="size-2 rounded-full bg-emerald-600" />
            {formatPlayersOnline(status.playersOnline)}
            {status.hasDayPass && " · Pass active until midnight"}
          </p>
        </motion.div>
        <motion.div layout="position" transition={spring}>
          <Link href="/wallet" className="flex items-center gap-3 rounded-[1.4rem] bg-play-lilac px-4 py-2.5 motion-safe:transition-transform motion-safe:active:scale-[0.98]">
            <Image src="/play/wallet.svg" alt="" width={52} height={47} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium">My wallet</p>
              <p className="break-words font-bold">
                <BalanceCounter coins={status.balanceCoins} /> {status.balanceCoins === 1 ? "coin" : "coins"}
              </p>
            </div>
            <span className="flex items-center gap-1 rounded-full bg-white/70 px-3 py-2 text-xs font-semibold">Top up <ArrowUpRight className="size-4" /></span>
          </Link>
          <section className="mt-5">
            <h2 className="text-lg font-bold tracking-tight">Recent matches</h2>
            {history.data ? <MatchList matches={history.data} today={status.today} /> : history.isError ? (
              <button type="button" className="py-3 text-sm underline" onClick={() => void history.refetch()}>Couldn’t load matches. Retry</button>
            ) : <p className="py-3 text-sm" role="status">Loading scores…</p>}
          </section>
        </motion.div>
      </div>
    </LayoutGroup>
  );
}
