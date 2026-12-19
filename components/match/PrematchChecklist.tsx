"use client";

import { Suspense, useState } from "react";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, Gamepad2, Loader2, Swords, Tv } from "lucide-react";
import { MatchCodeStep } from "./MatchCodeStep";
import { fcLobby } from "@/lib/match/fcLobby";
import { STATUS_KEY } from "@/lib/play/queryKeys";
import { GametagDialog } from "@/components/match/GametagDialog";
import { OAuthReturnToast } from "@/components/play/OAuthReturnToast";
import { StreamLinkButtons } from "@/components/play/StreamLinkButtons";
import { Button, MobileButton } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi, matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoom, MobileLobbyAction, StreamGate, StreamPlatform } from "@/lib/api/types";
import { KIT_COLOR_PRESETS } from "@/lib/match/kit-color-presets";
import {
  canKickoffPrematch,
  fcMobilePlayerName,
  presentationComplete,
  streamStepComplete,
} from "@/lib/play/playSteps";
import { cn } from "@/lib/utils";

export function StreamStatus({ gate, isP1, opponentName }: { gate: StreamGate | null; isP1: boolean; opponentName: string }) {
  if (!gate) return <p role="status">Can’t verify live status yet. Retry the stream check.</p>;
  const mine = isP1 ? gate.player1 : gate.player2;
  const theirs = isP1 ? gate.player2 : gate.player1;
  const describe = (player: StreamGate["player1"]) =>
    player.isLive ? `Live on ${player.platform}` : player.activated ? `${player.platform} activated, not live` : "Not activated";
  return (
    <div role="status" className="space-y-1 [overflow-wrap:anywhere]">
      <p>You · {describe(mine)}</p>
      <p>{opponentName} · {describe(theirs)}</p>
      {!gate.atLeastOneLive && gate.atLeastOneActivated && <p>No live stream detected. Check your broadcast or try the other player’s stream.</p>}
    </div>
  );
}

function StepHeader({
  num,
  title,
  complete,
  open,
  disabled,
  onClick,
}: {
  num: number;
  title: string;
  complete: boolean;
  open: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" disabled={disabled} aria-expanded={open} onClick={onClick} className="flex w-full items-center justify-between gap-3 p-4 text-left">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-black",
            complete ? "bg-play-mint" : open ? "bg-play-blue" : "bg-muted text-muted-foreground",
          )}
        >
          {complete ? <CheckCircle2 className="size-4" /> : num}
        </div>
        <span className={cn("text-sm font-semibold", !complete && !open && "text-muted-foreground")}>
          {title}
        </span>
      </div>
      <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
    </button>
  );
}

export function PrematchChecklist({
  room,
  gate,
  userId,
}: {
  room: MatchRoom;
  gate: StreamGate | null;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: fcMobileApi.status });
  const code = room.roomCode;
  const isP1 = room.match.player1Id === userId;
  const me = isP1 ? room.match.player1 : room.match.player2;
  const opponent = isP1 ? room.match.player2 : room.match.player1;
  const opponentName = fcMobilePlayerName(opponent);
  const myName = status.data?.profile?.inGameName || fcMobilePlayerName(me);
  const verification = gate?.verificationCode ?? room.verificationCode;
  const mySide = isP1 ? room.player1Side : room.player2Side;
  const theirSide = isP1 ? room.player2Side : room.player1Side;
  const myKit = isP1 ? room.player1KitColor : room.player2KitColor;
  const theirKit = isP1 ? room.player2KitColor : room.player1KitColor;

  const [gametagConfirmed, setGametagConfirmed] = useState(false);
  const lobbyKey = ["mobile-lobby", code, userId] as const;
  const snapshot = useQuery({
    queryKey: lobbyKey,
    queryFn: () => matchRoomApi.mobileLobby(code),
    refetchInterval: 2500,
    refetchOnWindowFocus: "always",
    retry: false,
    gcTime: 0,
  });
  const lobby = snapshot.isSuccess ? fcLobby(snapshot.data, userId, isP1, code, verification) : null;
  const send = useMutation({
    mutationFn: (body: MobileLobbyAction) => matchRoomApi.updateMobileLobby(code, body),
    onSuccess: async state => {
      await queryClient.cancelQueries({ queryKey: lobbyKey });
      queryClient.setQueryData(lobbyKey, state);
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => {
      void snapshot.refetch();
      void queryClient.invalidateQueries({ queryKey: ["room", code] });
    },
  });
  const [gametagOpen, setGametagOpen] = useState(true);

  const streamReady = streamStepComplete(gate);
  const lobbyReady = !!lobby?.ready;
  const presentationReady = lobbyReady && presentationComplete(room);
  const canStart = canKickoffPrematch({
    gametagConfirmed,
    lobbyReady,
    streamReady,
    presentationReady,
  });

  const steps = [gametagConfirmed, lobbyReady, streamReady, presentationReady];
  const completedCount = steps.filter(Boolean).length;
  const nextStep = steps.indexOf(false) + 1;
  const [manualStep, setManualStep] = useState<{ step: number; progress: string } | null>(null);
  const progress = `${steps.join(",")}:${lobby?.revision ?? ""}`;
  const openStep = manualStep?.progress === progress ? manualStep.step : nextStep;
  const setOpenStep = (step: number) => setManualStep({ step: openStep === step ? 0 : step, progress });

  const refreshRoom = () => {
    void queryClient.invalidateQueries({ queryKey: ["room", code] });
    void queryClient.invalidateQueries({ queryKey: ["gate", code] });
  };

  const action = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSettled: () => {
      refreshRoom();
      void snapshot.refetch();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(ok);
    } catch {
      toast.error("Could not copy");
    }
  };

  return (
    <div className="overflow-hidden rounded-play bg-white">
      <Suspense fallback={null}><OAuthReturnToast /></Suspense>
      <div className="bg-play-lilac p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight">Before kickoff</h2>
          <span className="text-xs font-semibold">{completedCount}/4 ready</span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/70">
          <motion.div className="h-full origin-left rounded-full bg-play-stat" initial={false} animate={{ scaleX: completedCount / 4 }} />
        </div>
        <p className="mt-3 text-xs">One player must stream live. The match is recorded for AI score verification. Keep private invites off stream.</p>
        {streamReady && gate && (
          <p className="mt-2 flex items-center gap-2 break-all text-sm font-semibold"><Tv className="size-4 shrink-0" />
            Live: {[gate.player1.isLive && fcMobilePlayerName(room.match.player1), gate.player2.isLive && fcMobilePlayerName(room.match.player2)].filter(Boolean).join(", ") || "Stream verified"}
          </p>
        )}
      </div>

      <div className="divide-y divide-border/50">
        <div>
          <StepHeader num={1} title="Confirm your IGN" complete={gametagConfirmed} open={openStep === 1} onClick={() => setOpenStep(1)} />
          {openStep === 1 && (
            <div className="px-4 pb-5 space-y-3">
              <p className="text-sm text-muted-foreground">
                Check the name your opponent will see in the FC Mobile lobby.
              </p>
              <div className="rounded-2xl border border-border/50 bg-muted/30 p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Your IGN</p>
                <p className="text-xl font-black truncate">{myName || "Not set"}</p>
              </div>
              {gametagConfirmed ? (
                <Button type="button" variant="ghost" className="font-bold" onClick={() => setGametagOpen(true)}>
                  Change IGN
                </Button>
              ) : (
                <MobileButton type="button" onClick={() => setGametagOpen(true)}>
                  <Gamepad2 /> Confirm IGN
                </MobileButton>
              )}
            </div>
          )}
        </div>

        <div>
          <StepHeader num={2} title="FC Mobile lobby" complete={lobbyReady} open={openStep === 2} onClick={() => setOpenStep(2)} />
          {openStep === 2 && (
            snapshot.isPending ? <p role="status" className="px-4 pb-4">Checking lobby…</p>
              : !lobby ? (
                <div className="space-y-2 px-4 pb-4">
                  <p role="alert">Couldn’t load the lobby.</p>
                  <MobileButton type="button" tone="secondary" onClick={() => void snapshot.refetch()}>Retry</MobileButton>
                </div>
              ) : (
                <MatchCodeStep key={lobby.revision} lobby={lobby}
                  roomCode={code} verification={verification} pending={send.isPending || action.isPending} send={send.mutate}
                  copy={copy} />
              )
          )}
        </div>

        <div>
          <StepHeader num={3} title="Verify a live stream" complete={streamReady} open={openStep === 3} onClick={() => setOpenStep(3)} />
          {openStep === 3 && (
            <div className="px-4 pb-5 space-y-3">
              <div className="rounded-2xl bg-play-field p-3 text-sm">
                <StreamStatus gate={gate} isP1={isP1} opponentName={opponentName} />
                <button type="button" className="min-h-11 font-semibold text-play-link underline" onClick={refreshRoom}>Retry stream check</button>
              </div>
              <p className="text-sm text-play-muted">Either or both players can stream. Link your account here if needed.</p>
              <StreamLinkButtons returnPath={`/match/${encodeURIComponent(code)}`} />
              <p className="text-sm text-play-muted">Go live on your linked channel, then activate it below. Use only the stream title code, never the private lobby invite.</p>
              {verification && (
                <button type="button" onClick={() => void copy(verification, "Code copied")} className="w-full rounded-2xl border border-primary/20 bg-primary/5 px-4 py-4 text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Stream title code</p>
                  <p className="text-2xl font-black font-mono tracking-[0.18em]">{verification}</p>
                </button>
              )}
              <div className="space-y-2">
                {(["TWITCH", "YOUTUBE"] as StreamPlatform[]).map((p) => (
                  <MobileButton
                    key={p}
                    type="button"
                    tone="secondary"
                    disabled={action.isPending}
                    aria-busy={action.isPending}
                    onClick={() => action.mutate(() => matchRoomApi.activateStream(code, p))}
                  >
                    Activate {p === "TWITCH" ? "Twitch" : "YouTube"}
                  </MobileButton>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <StepHeader num={4} title="Team, side and jersey" complete={presentationReady} disabled={!lobbyReady} open={openStep === 4} onClick={() => setOpenStep(4)} />
          {lobby?.ready && openStep === 4 && (
            <div className="px-4 pb-5 space-y-4">
              <p className="text-sm text-play-muted">Choose your team and jersey in FC Mobile. Match your side and jersey colour here. Home is on the left.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={mySide === "HOME" ? "default" : "outline"}
                  className="h-12 rounded-2xl font-bold"
                  disabled={action.isPending || theirSide === "HOME"}
                  onClick={() => action.mutate(() => matchRoomApi.setPresentation(code, { side: "HOME", mobileLobbyRevision: lobby.revision }))}
                >
                  Home (left)
                </Button>
                <Button
                  type="button"
                  variant={mySide === "AWAY" ? "default" : "outline"}
                  className="h-12 rounded-2xl font-bold"
                  disabled={action.isPending || theirSide === "AWAY"}
                  onClick={() => action.mutate(() => matchRoomApi.setPresentation(code, { side: "AWAY", mobileLobbyRevision: lobby.revision }))}
                >
                  Away (right)
                </Button>
              </div>
              {theirSide && (
                <p className="text-xs font-bold text-muted-foreground">
                  {opponentName} chose {theirSide === "HOME" ? "home" : "away"}
                  {theirKit ? ` · ${theirKit}` : ""}.
                </p>
              )}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">Your jersey</p>
                <div className="grid grid-cols-4 gap-2">
                  {KIT_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      className={cn(
                        "h-11 rounded-xl border-2",
                        myKit?.toUpperCase() === preset.hex ? "border-primary ring-2 ring-primary/30" : "border-border/50",
                      )}
                      style={{ backgroundColor: preset.hex }}
                      aria-label={preset.label}
                      aria-pressed={myKit?.toUpperCase() === preset.hex}
                      disabled={action.isPending}
                      onClick={() => action.mutate(() => matchRoomApi.setPresentation(code, { kitColor: preset.hex, mobileLobbyRevision: lobby.revision }))}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-5 border-t border-border/50">
        <MobileButton
          type="button"
          disabled={!canStart || action.isPending || send.isPending}
          aria-busy={action.isPending}
          onClick={() => lobby && action.mutate(() => matchRoomApi.start(code, lobby.revision))}
        >
          {action.isPending ? <Loader2 className="motion-safe:animate-spin" /> : <Swords />}
          {canStart ? "Kick off" : "Complete steps to kick off"}
        </MobileButton>
        {!gametagConfirmed && <p className="mt-2 text-center text-[11px] font-bold text-amber-600">Confirm your IGN.</p>}
        {gametagConfirmed && !lobbyReady && (
          <p className="mt-2 text-center text-xs text-play-muted">Both players must confirm the same FC Mobile lobby.</p>
        )}
        {gametagConfirmed && lobbyReady && !streamReady && (
          <p className="mt-2 text-center text-xs text-play-muted">Waiting for one verified live stream.</p>
        )}
        {gametagConfirmed && lobbyReady && streamReady && !presentationReady && (
          <p className="mt-2 text-center text-[11px] font-bold text-amber-600">Both players must set home/away and jersey colour.</p>
        )}
      </div>

      <GametagDialog
        open={gametagOpen}
        onOpenChange={setGametagOpen}
        status={status.data}
        onConfirmed={() => setGametagConfirmed(true)}
      />
    </div>
  );
}
