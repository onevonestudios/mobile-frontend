"use client";

import { Minus, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 rounded-[1.25rem] bg-play-blue px-1 py-3 last:bg-play-peach">
      <p className="max-w-full truncate px-1 text-xs font-semibold">{label}</p>
      <motion.span key={value} initial={{ scale: 0.85 }} animate={{ scale: 1 }} aria-live="polite"
        className="text-center text-4xl font-bold tabular-nums tracking-tight">{value}</motion.span>
      <div className="flex w-full flex-wrap items-center justify-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          className="size-11 rounded-full border-0 p-0"
          disabled={value === 0}
          onClick={() => onChange(Math.max(0, value - 1))}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="size-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          className="size-11 rounded-full border-0 p-0"
          disabled={value === 99}
          onClick={() => onChange(Math.min(99, value + 1))}
          aria-label={`Increase ${label}`}
        >
          <Plus className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/** Score entry from the player's own point of view: "You" vs the opponent. */
export function ScoreInput({
  opponentName,
  mine,
  theirs,
  onChange,
}: {
  opponentName: string;
  mine: number;
  theirs: number;
  onChange: (mine: number, theirs: number) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Stepper label="You" value={mine} onChange={(n) => onChange(n, theirs)} />
      <Stepper label={opponentName} value={theirs} onChange={(n) => onChange(mine, n)} />
    </div>
  );
}
