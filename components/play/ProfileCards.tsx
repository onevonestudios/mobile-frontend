"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Smartphone, Ticket } from "lucide-react";
import type { FcMobileStatus, MobilePlatform } from "@/lib/api/types";
import { formatCoins, formatLocalNgPhone, platformLabel } from "@/lib/format";
import { BalanceCounter, PlayArt, spring } from "./PlayMotion";
import { StreamLinkButtons } from "./StreamLinkButtons";

type ProfileOverview = Pick<FcMobileStatus, "phone" | "profile" | "displayName" | "hasDayPass" | "balanceCoins" | "prices">;

export function ProfileSummary({ status, email }: { status: ProfileOverview; email: string }) {
  return (
    <>
      <section className="flex items-center justify-between gap-2 rounded-play bg-play-blue p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold">My profile</p>
          <h1 className="my-1 break-words text-2xl font-bold leading-tight tracking-tight">
            {status.profile?.inGameName || status.displayName || "Player"}
          </h1>
          <p className="text-[13px] [overflow-wrap:anywhere]">{email}</p>
          {status.phone && <p className="mt-1 text-xs">{formatLocalNgPhone(status.phone)}</p>}
        </div>
        <PlayArt name="jersey" className="-mr-2 w-[34%] max-w-32 shrink-0" />
      </section>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/wallet" className="flex min-h-32 flex-col rounded-[1.5rem] bg-play-lilac p-4 motion-safe:transition-transform motion-safe:active:scale-[0.97]">
          <span className="flex items-center justify-between gap-1 text-xs font-semibold">
            Wallet <ArrowUpRight className="size-4 shrink-0" />
          </span>
          <span className="my-1 break-words text-xl font-bold tracking-tight">
            <BalanceCounter coins={status.balanceCoins} />
          </span>
          <span className="text-xs">{status.balanceCoins === 1 ? "coin" : "coins"}</span>
          <span className="mt-auto pt-2 text-xs font-semibold underline underline-offset-4">Top up</span>
        </Link>
        <Link href="/play" className={`flex flex-col rounded-[1.5rem] p-4 motion-safe:transition-transform motion-safe:active:scale-[0.97] ${status.hasDayPass ? "bg-play-mint" : "bg-play-peach"}`}>
          <span className="flex items-center justify-between gap-1 text-xs font-semibold">
            Day pass <Ticket className="size-4 shrink-0" />
          </span>
          <span className="my-1 text-xl font-bold tracking-tight">{status.hasDayPass ? "Active" : "Inactive"}</span>
          <span className="text-xs">{status.hasDayPass ? "Until midnight" : formatCoins(status.prices.dayPassCoins)}</span>
          <span className="mt-auto pt-2 text-xs font-semibold underline underline-offset-4">
            {status.hasDayPass ? "Go to Play" : "Get a pass"}
          </span>
        </Link>
      </div>
    </>
  );
}

export function DevicePicker({ platform, onChange }: {
  platform: MobilePlatform | null;
  onChange: (platform: MobilePlatform | null) => void;
}) {
  const reduced = useReducedMotion();
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Device <span className="font-normal text-play-muted">(optional)</span></legend>
      <div className="grid grid-cols-2 gap-2">
        {(["ANDROID", "IOS"] as const).map((device) => {
          const selected = device === platform;
          return (
            <button
              key={device} type="button"
              aria-pressed={selected} onClick={() => onChange(selected ? null : device)}
              className="relative isolate flex h-12 items-center justify-center gap-2 rounded-2xl bg-play-field text-sm font-semibold"
            >
              {selected && (
                <motion.span layoutId={reduced ? undefined : "selected-device"} transition={spring}
                  className="absolute inset-0 -z-10 rounded-2xl bg-play-mint ring-1 ring-inset ring-play-ink/20" />
              )}
              {selected ? <Check className="size-4" /> : <Smartphone className="size-4" />}
              {platformLabel(device)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function StreamingCard({ linked }: { linked: boolean }) {
  return (
    <section className="space-y-3 rounded-play bg-white p-5">
      <div>
        <h2 className="text-lg font-bold tracking-tight">Streaming</h2>
        <p className="mt-1 text-[13px] text-play-muted">One player must go live before kickoff. You can link an account now or in the match room.</p>
      </div>
      {linked ? (
        <p className="flex items-center gap-2 rounded-2xl bg-play-lilac p-3 text-sm font-medium">
          <Check className="size-4" /> Streaming account linked
        </p>
      ) : <StreamLinkButtons returnPath="/profile" />}
    </section>
  );
}
