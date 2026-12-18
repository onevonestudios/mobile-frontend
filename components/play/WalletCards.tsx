"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Ticket } from "lucide-react";
import { BalanceCounter, PlayArt, spring } from "./PlayMotion";
import { formatCoins } from "@/lib/format";

export function WalletBalance({ coins, price, active }: { coins: number; price: number; active: boolean }) {
  return (
    <section className="rounded-play bg-play-lilac px-5 pb-4 pt-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-medium">Available coins</h2>
          <p className="my-1 break-words text-4xl font-bold tracking-tight"><BalanceCounter coins={coins} /></p>
          <p className="text-xs">1 coin = ₦1</p>
        </div>
        <PlayArt name="wallet" className="w-[35%] max-w-32 shrink-0" />
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-black/10 pt-3 text-xs font-medium">
        <Ticket aria-hidden className="size-4 shrink-0" />
        {active ? "Your day pass is active until midnight." : `Today’s match pass costs ${formatCoins(price)}.`}
      </div>
    </section>
  );
}

export function TopUpChoices({ amount, onChange }: { amount: string; onChange: (value: string) => void }) {
  const reduced = useReducedMotion();
  return (
    <div role="group" aria-label="Quick top-up amounts" className="grid grid-cols-2 gap-1.5 min-[365px]:grid-cols-4">
      {[500, 1000, 2000, 5000].map((value) => {
        const selected = Number(amount) === value;
        return (
          <button
            key={value} type="button" aria-pressed={selected}
            onClick={() => onChange(String(value))}
            className="relative isolate h-11 rounded-full bg-play-field text-xs font-semibold"
          >
            {selected && (
              <motion.span layoutId={reduced ? undefined : "top-up-choice"} transition={spring}
                className="absolute inset-0 -z-10 rounded-full bg-play-mint ring-1 ring-inset ring-play-ink/20" />
            )}
            ₦{value.toLocaleString("en-NG")}
          </button>
        );
      })}
    </div>
  );
}
