"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronDown, Shuffle, Ticket, Trophy } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import type { FcMobilePricing } from "@/lib/api/types";
import { formatCoins, sumCoins } from "@/lib/format";
import { Counter, PlayArt, spring } from "./PlayMotion";

function HowToPlay({ pricing }: { pricing?: FcMobilePricing }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduced = useReducedMotion();
  const steps = [
    {
      icon: Ticket, title: "Get today’s pass", color: "bg-play-lilac",
      body: `${pricing ? `A pass costs ${formatCoins(pricing.dayPassCoins)}.` : "Get a day pass to play."} Pay with coins or airtime and play unlimited matches until midnight in Lagos.`,
    },
    {
      icon: Shuffle, title: "Find an opponent", color: "bg-play-blue",
      body: "Tap Find Match. Once paired, either player can host Head to Head and share a private code or EA link in the room. One player must go live on Twitch or YouTube before kickoff. Android and iOS players can play each other.",
    },
    {
      icon: Trophy, title: "Earn points and win prizes", color: "bg-play-gold",
      body: "Confirm the score after each match. A win earns 3 points and a draw earns 1. Your points count toward both the daily and monthly rankings.",
    },
  ];
  return (
    <section className="rounded-play bg-white px-4 pb-1 pt-5">
      <h2 className="mb-1 text-lg font-bold tracking-tight">How to play</h2>
      <ol className="divide-y divide-black/5">
        {steps.map(({ icon: Icon, title, color, body }, index) => (
          <li key={title}>
            <button
              type="button" aria-expanded={open === index}
              onClick={() => setOpen(open === index ? null : index)}
              className="flex w-full items-center gap-3 py-3 text-left text-sm font-semibold"
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${color}`}>
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="flex-1">{title}</span>
              <ChevronDown aria-hidden className={`size-4 motion-safe:transition-transform ${open === index ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {open === index && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.2 }} className="overflow-hidden"
                >
                  <p className="pb-4 pl-[52px] text-[13px] leading-relaxed text-play-muted">{body}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Landing({ signedIn, pricing }: { signedIn: boolean; pricing?: FcMobilePricing }) {
  const reduced = useReducedMotion();
  const places = pricing?.dailyPrizeCoins.filter((coins) => coins > 0).length;
  const days = pricing?.monthlyMinPassDays;
  const prizes = [
    {
      title: "Daily pool", href: "/leaderboard", color: "bg-play-blue",
      amount: pricing && sumCoins(pricing.dailyPrizeCoins),
      rule: !places ? "See daily rankings" : places === 1 ? "Winner takes all" : `Shared by the top ${places}`,
    },
    {
      title: "Grand prize", href: "/leaderboard?period=month", color: "bg-play-peach",
      amount: pricing && (pricing.monthlyPrizeCoins[0] ?? 0),
      rule: days ? `First place · ${days} pass ${days === 1 ? "day" : "days"} to qualify` : "See monthly rankings",
    },
  ];
  return (
    <div className="space-y-3 text-play-ink">
      <section className="overflow-hidden rounded-play bg-play-mint p-5">
        <div className="flex items-center justify-between">
          <div className="relative z-10">
            <p className="mb-2 text-xs font-semibold">EA SPORTS FC Mobile</p>
            <h1 className="text-[clamp(1.875rem,9vw,2.6rem)] font-extrabold leading-[1.04] tracking-[-0.055em]">
              Play 1v1.<br />Win daily.
            </h1>
          </div>
          <PlayArt name="cup" className="-mr-4 w-[48%] max-w-44 shrink-0" />
        </div>
        <p className="mb-4 mt-3 text-sm leading-relaxed">
          Play for cash every day. Your points add up for the monthly grand prize.
        </p>
        <MobileButton asChild>
          <Link href={signedIn ? "/play" : "/register"}>
            {signedIn ? "Go to Play" : "Create an account"} <ArrowRight />
          </Link>
        </MobileButton>
      </section>
      <div className="grid grid-cols-2 gap-3">
        {prizes.map(({ title, href, color, amount, rule }, i) => (
          <motion.div
            key={href} initial={reduced ? false : { y: 12 }} animate={{ y: 0 }}
            transition={{ ...spring, delay: 0.05 * (i + 1) }} whileTap={reduced ? undefined : { scale: 0.97 }}
          >
            <Link href={href} className={`flex h-full min-h-36 flex-col rounded-[1.5rem] p-3.5 ${color}`}>
              <h2 className="flex items-center justify-between gap-1 text-[13px] font-semibold">
                {title}<ArrowUpRight className="size-4 shrink-0" />
              </h2>
              <p className={`mt-2 break-words font-bold tracking-tight ${amount && amount > 999999 ? "text-base" : "text-[clamp(1.125rem,6vw,1.5rem)]"}`}>
                {amount === undefined ? (i === 0 ? "Today" : "Monthly") : <>₦<Counter value={amount} /></>}
              </p>
              <div className="mt-auto flex items-end justify-between gap-1 pt-2">
                <p className="text-[11px] font-medium leading-snug">{rule}</p>
                <PlayArt name={i === 0 ? "wallet" : "crown"} className="-mr-1 w-[32%] max-w-14 shrink-0" />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
      <HowToPlay pricing={pricing} />
      {!signedIn && (
        <p className="px-3 py-2 text-center text-sm text-play-muted">
          Already play on console? <Link href="/login" className="font-semibold text-play-link underline underline-offset-4">Sign in</Link> with the same account to use your coins.
        </p>
      )}
    </div>
  );
}
