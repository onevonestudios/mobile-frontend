"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ScoreInput } from "@/components/match/ScoreInput";
import { MobileButton } from "@/components/ui/button";
import type { MatchRoom, StreamGate, StreamPlatform } from "@/lib/api/types";
import { toPlayerOrder } from "@/lib/play/playSteps";

export function ScoreReportStatus({ sealed }: { sealed: boolean }) {
  return (
    <p role="status" className="text-sm font-medium text-play-muted">
      {sealed
        ? "Your score is sealed. A reviewer will check the match after your opponent submits or time runs out."
        : "A reviewer will check the score reports and stream evidence. Points are pending until the result is approved."}
    </p>
  );
}

export function ScoreSubmit({
  room, userId, opponentName, onSubmit, pending,
}: {
  room: MatchRoom;
  userId: string;
  opponentName: string;
  onSubmit: (p1: number, p2: number) => void;
  pending: boolean;
}) {
  // Never seed an independent report with a live or opponent score.
  const [[mine, theirs], setScore] = useState<[number, number]>([0, 0]);
  return (
    <fieldset className="min-w-0 space-y-4" disabled={pending}>
      <legend className="text-sm font-medium text-play-muted">
        Enter the full-time score. Reports stay private until both players submit or time runs out. You can only submit once.
      </legend>
      <ScoreInput opponentName={opponentName} mine={mine} theirs={theirs} onChange={(m, t) => setScore([m, t])} />
      <MobileButton
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={() => onSubmit(...toPlayerOrder(userId, room, mine, theirs))}
      >
        {pending && <Loader2 className="motion-safe:animate-spin" />}
        Submit final score
      </MobileButton>
    </fieldset>
  );
}

export function InPlayStreams({
  gate, isP1, retry, pending, failed,
}: {
  gate: StreamGate | null;
  isP1: boolean;
  retry: (platform: StreamPlatform) => void;
  pending: boolean;
  failed: boolean;
}) {
  const mine = isP1 ? gate?.player1 : gate?.player2;
  const opponent = isP1 ? gate?.player2 : gate?.player1;
  const platform = mine?.platform;
  return (
    <div className="space-y-3 rounded-2xl bg-play-lilac p-4 text-sm text-play-ink">
      <p role="status" className="font-semibold">
        {failed ? "Stream status unavailable. Checking again…" : !gate ? "Checking streams…" : (
          <>Your stream: {mine?.isLive ? "live" : "not live"} · Rival: {opponent?.isLive ? "live" : "not live"}</>
        )}
      </p>
      {!failed && gate && !mine?.isLive && (
        <>
          <p>Restart your broadcast, then retry activation. Keep streaming through full time.</p>
          {(["TWITCH", "YOUTUBE"] as const).map((p) =>
            platform && platform !== p ? null : (
              <MobileButton key={p} type="button" tone="secondary" disabled={pending} onClick={() => retry(p)}>
                Retry {p === "TWITCH" ? "Twitch" : "YouTube"} activation
              </MobileButton>
            ),
          )}
        </>
      )}
    </div>
  );
}
