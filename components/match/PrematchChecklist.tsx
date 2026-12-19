"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, Gamepad2, Loader2, Swords, Tv } from "lucide-react";
import { MatchCodeStep } from "./MatchCodeStep";
import { appendChatMessage } from "@/lib/match/chat";
import { fcLobby } from "@/lib/match/fcLobby";
import { roomChatQuery } from "@/lib/match/roomChatQuery";
import { GametagDialog } from "@/components/match/GametagDialog";
import { TwitchIcon, YoutubeIcon } from "@/components/play/StreamLinkButtons";
import { Button, MobileButton } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi, matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoom, StreamGate, StreamPlatform } from "@/lib/api/types";
import { KIT_COLOR_PRESETS } from "@/lib/match/kit-color-presets";
import {
  canKickoffPrematch,
  fcMobilePlayerName,
  presentationComplete,
  streamStepComplete,
} from "@/lib/play/playSteps";
import { cn } from "@/lib/utils";

const STATUS_KEY = ["fc-mobile", "status"] as const;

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
  const chat = roomChatQuery(code, userId);
  const history = useQuery(chat);
  const lobby = fcLobby(room, userId, history.data?.messages ?? []);
  const send = useMutation({
    mutationFn: (text: string) => matchRoomApi.sendChat(code, text),
    onSuccess: message => {
      queryClient.setQueryData(chat.queryKey, previous => appendChatMessage(previous, message, userId));
    },
    onError: () => toast.error("Couldn’t send to match chat. Please try again."),
  });
  const [streamSkipped, setStreamSkipped] = useState(false);
  const [gametagOpen, setGametagOpen] = useState(true);

  const streamReady = streamStepComplete(gate, streamSkipped);
  const presentationReady = lobby.ready && presentationComplete(room);
  const canStart = canKickoffPrematch({
    gametagConfirmed,
    lobbyReady: lobby.ready,
    streamReady,
    presentationReady,
  });

  const steps = [gametagConfirmed, lobby.ready, streamReady, presentationReady];
  const completedCount = steps.filter(Boolean).length;
  const nextStep = steps.indexOf(false) + 1;
  const [manualStep, setManualStep] = useState<{ step: number; progress: string } | null>(null);
  const progress = `${steps.join(",")}:${lobby.invite?.id ?? ""}`;
  const openStep = manualStep?.progress === progress ? manualStep.step : nextStep;
  const setOpenStep = (step: number) => setManualStep({ step: openStep === step ? 0 : step, progress });

  const refreshRoom = () => {
    void queryClient.invalidateQueries({ queryKey: ["room", code] });
    void queryClient.invalidateQueries({ queryKey: ["gate", code] });
  };

  const action = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: refreshRoom,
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
      <div className="bg-play-lilac p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight">Before kickoff</h2>
          <span className="text-xs font-semibold">{completedCount}/4 ready</span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/70">
          <motion.div className="h-full origin-left rounded-full bg-play-stat" initial={false} animate={{ scaleX: completedCount / 4 }} />
        </div>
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
          <StepHeader num={2} title="FC Mobile match code" complete={lobby.ready} open={openStep === 2} onClick={() => setOpenStep(2)} />
          {openStep === 2 && (
            history.isPending ? <p role="status" className="px-4 pb-4">Checking match chat…</p>
              : history.isError && !history.data ? (
                <div className="space-y-2 px-4 pb-4">
                  <p role="alert">Couldn’t load match chat.</p>
                  <MobileButton type="button" tone="secondary" onClick={() => void history.refetch()}>Retry</MobileButton>
                </div>
              ) : (
                <MatchCodeStep key={lobby.invite?.id ?? code} lobby={lobby} userId={userId}
                  roomCode={code} verification={verification} pending={send.isPending} send={send.mutate}
                  copy={value => void copy(value, "Match code copied")} />
              )
          )}
        </div>

        <div>
          <StepHeader num={3} title="Stream (optional)" complete={streamReady} open={openStep === 3} onClick={() => setOpenStep(3)} />
          {openStep === 3 && (
            <div className="px-4 pb-5 space-y-3">
              <p className="text-sm text-muted-foreground">
                One live stream is enough. You can skip this and kick off without streaming.
              </p>
              {verification && (
                <button type="button" onClick={() => void copy(verification, "Code copied")} className="w-full rounded-2xl border border-primary/20 bg-primary/5 px-4 py-4 text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Stream title code</p>
                  <p className="text-2xl font-black font-mono tracking-[0.18em]">{verification}</p>
                </button>
              )}
              <div className="grid grid-cols-2 gap-3">
                {(["TWITCH", "YOUTUBE"] as StreamPlatform[]).map((p) => (
                  <Button
                    key={p}
                    variant="outline"
                    className="h-12 rounded-2xl text-xs font-bold uppercase tracking-widest"
                    disabled={action.isPending}
                    onClick={() => action.mutate(() => matchRoomApi.activateStream(code, p))}
                  >
                    {p === "TWITCH" ? <TwitchIcon className="mr-2 size-4 text-[#9146FF]" /> : <YoutubeIcon className="mr-2 size-4 text-[#FF0000]" />}
                    {p === "TWITCH" ? "Twitch" : "YouTube"}
                  </Button>
                ))}
              </div>
              {gate?.atLeastOneActivated ? (
                <p className="flex items-center gap-2 text-sm font-bold text-emerald-600">
                  <Tv className="size-4" /> One stream is active — you can continue.
                </p>
              ) : (
                <Button type="button" variant="outline" className="w-full h-12 rounded-2xl font-bold" onClick={() => setStreamSkipped(true)}>
                  Skip streaming
                </Button>
              )}
            </div>
          )}
        </div>

        <div>
          <StepHeader num={4} title="Team, side and jersey" complete={presentationReady} disabled={!lobby.ready} open={openStep === 4} onClick={() => setOpenStep(4)} />
          {lobby.ready && openStep === 4 && (
            <div className="px-4 pb-5 space-y-4">
              <p className="text-sm text-play-muted">Choose your team and jersey in FC Mobile. Match your side and jersey colour here. Home is on the left.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={mySide === "HOME" ? "default" : "outline"}
                  className="h-12 rounded-2xl font-bold"
                  disabled={action.isPending || theirSide === "HOME"}
                  onClick={() => action.mutate(() => matchRoomApi.setPresentation(code, { side: "HOME" }))}
                >
                  Home (left)
                </Button>
                <Button
                  type="button"
                  variant={mySide === "AWAY" ? "default" : "outline"}
                  className="h-12 rounded-2xl font-bold"
                  disabled={action.isPending || theirSide === "AWAY"}
                  onClick={() => action.mutate(() => matchRoomApi.setPresentation(code, { side: "AWAY" }))}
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
                      onClick={() => action.mutate(() => matchRoomApi.setPresentation(code, { kitColor: preset.hex }))}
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
          onClick={() => action.mutate(() => matchRoomApi.start(code))}
        >
          {action.isPending ? <Loader2 className="motion-safe:animate-spin" /> : <Swords />}
          {canStart ? "Kick off" : "Complete steps to kick off"}
        </MobileButton>
        {!gametagConfirmed && <p className="mt-2 text-center text-[11px] font-bold text-amber-600">Confirm your IGN.</p>}
        {gametagConfirmed && !lobby.ready && (
          <p className="mt-2 text-center text-xs text-play-muted">Both players must confirm the same FC Mobile lobby.</p>
        )}
        {gametagConfirmed && lobby.ready && !streamReady && (
          <p className="mt-2 text-center text-[11px] font-bold text-amber-600">Skip streaming or activate one stream.</p>
        )}
        {gametagConfirmed && lobby.ready && streamReady && !presentationReady && (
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
