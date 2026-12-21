"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Radio, ShieldCheck, XCircle, Zap } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CancelMatchButton, OpponentCancelledDialog } from "@/components/match/CancelMatchDialog";
import { MatchRoomChat } from "@/components/match/MatchRoomChat";
import { MatchAward, MatchBoard } from "@/components/match/MatchBoard";
import { PrematchChecklist } from "@/components/match/PrematchChecklist";
import { QuickPrematch } from "@/components/match/QuickPrematch";
import { MatchdayStream } from "@/components/match/MatchdayStream";
import { InPlayStreams, ScoreReportStatus, ScoreSubmit } from "@/components/match/ScoreSubmit";
import { MobileButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoom, StreamGate } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useMatchdayMetrics } from "@/lib/match/useMatchdayMetrics";
import { canCancelUnstarted, fcMobilePlayerName, roomPhase, shouldAutoJoin, type RoomPhase } from "@/lib/play/playSteps";

const ROOM_POLL_MS = 5000;

function ActionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Clock;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-play bg-white">
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-play-lilac">
            <Icon className="size-5" />
          </div>
          <h2 className="min-w-0 break-words font-bold tracking-tight text-lg leading-tight">{title}</h2>
        </div>
        {children}
      </div>
    </div>
  );
}

function PhasePanel({
  phase,
  room,
  gate,
  gateFailed,
  userId,
}: {
  phase: RoomPhase;
  room: MatchRoom;
  gate: StreamGate | null;
  gateFailed: boolean;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const code = room.roomCode;
  const isP1 = room.match.player1Id === userId;
  const opponent = isP1 ? room.match.player2 : room.match.player1;
  const opponentName = fcMobilePlayerName(opponent);

  const action = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["room", code] }),
        queryClient.invalidateQueries({ queryKey: ["gate", code] }),
      ]);
    },
    onError: (err: Error) => toast.error(err.message),
  });
  const run = (fn: () => Promise<unknown>) => action.mutate(fn);
  const attempted = useRef(false);
  const { mutate } = action;
  useEffect(() => {
    if (phase !== "join" || !room.mobileMatchdayV2) return;
    const arrive = () => {
      if (attempted.current || !shouldAutoJoin(room, userId, document.visibilityState === "visible")) return;
      attempted.current = true;
      mutate(() => matchRoomApi.join(code));
    };
    arrive();
    document.addEventListener("visibilitychange", arrive);
    return () => document.removeEventListener("visibilitychange", arrive);
  }, [code, mutate, phase, room, userId]);

  switch (phase) {
    case "join":
      if (room.mobileMatchdayV2 && !action.isError) {
        return <ActionCard icon={Clock} title="Joining your match…" />;
      }
      return (
        <ActionCard icon={ShieldCheck} title="You’ve been matched">
          <p className="text-sm text-muted-foreground font-medium">
            Join now. If a player doesn’t show, they forfeit.
          </p>
          <MobileButton
            onClick={() => run(() => matchRoomApi.join(code))}
            disabled={action.isPending}
          >
            {action.isPending ? <Loader2 className="motion-safe:animate-spin" /> : <Zap />}
            {room.mobileMatchdayV2 ? "Retry joining room" : "Join room"}
          </MobileButton>
        </ActionCard>
      );
    case "waiting_opponent":
      return (
        <ActionCard icon={Clock} title={`Waiting for ${opponentName}`}>
          <p className="text-sm text-muted-foreground font-medium">
            Once you both join, either player can host and share a private FC Mobile invitation here.
          </p>
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-muted/40 border border-border/50 py-4 text-sm font-bold text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Opponent joining…
          </div>
        </ActionCard>
      );
    case "prematch":
      if (room.mobileMatchdayV2) {
        return <QuickPrematch room={room} gate={gate} gateFailed={gateFailed} userId={userId} />;
      }
      return <PrematchChecklist key={room.id} room={room} gate={gateFailed ? null : gate} userId={userId} />;
    case "in_play":
    case "confirm_score":
      return (
        <ActionCard
          icon={phase === "in_play" ? Radio : CheckCircle2}
          title={phase === "in_play" ? "Match in progress" : "Report the final score"}
        >
          {phase === "in_play" && room.mobileMatchdayV2 && (
            <>
              <p role="status" className="rounded-2xl bg-play-mint p-4 font-semibold">
                Return to FC Mobile now. Start the game together there, then report the score at full time.
              </p>
              <MatchdayStream room={room} userId={userId} gate={gate} failed={gateFailed} inPlay />
            </>
          )}
          {phase === "in_play" && !room.mobileMatchdayV2 && (
            <InPlayStreams
              gate={gate}
              failed={gateFailed}
              isP1={isP1}
              pending={action.isPending}
              retry={(platform) => run(() => matchRoomApi.activateStream(code, platform))}
            />
          )}
          <ScoreSubmit
            key={room.id}
            room={room}
            userId={userId}
            opponentName={opponentName}
            pending={action.isPending}
            onSubmit={(p1, p2) => run(() => phase === "in_play"
              ? matchRoomApi.end(code, p1, p2)
              : matchRoomApi.confirmScore(code, p1, p2))}
          />
          {phase === "in_play" && (
            <MobileButton
              tone="secondary"
              className="border-play-danger/20 text-play-danger"
              onClick={() => run(() => matchRoomApi.reportDisconnect(code))}
              disabled={action.isPending || !!room.disconnectReportedAt}
            >
              <AlertTriangle className="mr-2 size-4" />
              {room.disconnectReportedAt ? "Disconnect reported" : "Report a disconnect"}
            </MobileButton>
          )}
        </ActionCard>
      );
    case "awaiting_opponent_confirm":
      return (
        <ActionCard icon={Clock} title={`Waiting for ${opponentName}`}>
          <ScoreReportStatus sealed />
          <MobileButton asChild tone="secondary"><Link href="/play">Back to Play</Link></MobileButton>
        </ActionCard>
      );
    case "under_review":
      return (
        <ActionCard icon={ShieldCheck} title="Result under review">
          <ScoreReportStatus sealed={false} />
          <MobileButton asChild tone="secondary"><Link href="/play">Back to Play</Link></MobileButton>
        </ActionCard>
      );
    case "finished":
      return (
        <>
          <MatchAward room={room} userId={userId} />
          <MobileButton asChild>
            <Link href="/play">Play again</Link>
          </MobileButton>
        </>
      );
    case "cancelled":
      return (
        <ActionCard icon={XCircle} title="Match cancelled">
          <p className="text-sm text-muted-foreground font-medium">
            {opponentName} cancelled before kickoff. This game is over — find a new opponent.
          </p>
          <MobileButton asChild>
            <Link href="/play">Find a new match</Link>
          </MobileButton>
        </ActionCard>
      );
    case "expired":
      return (
        <ActionCard icon={AlertTriangle} title="Room expired">
          <p className="text-sm text-muted-foreground font-medium">Forfeit rules apply if a player did not show.</p>
          <MobileButton asChild tone="secondary">
            <Link href="/play">Back to Play</Link>
          </MobileButton>
        </ActionCard>
      );
  }
}

function MatchRoomScreen({ roomCode }: { roomCode: string }) {
  const { user } = useAuth();
  const [cancelledNoticeDismissed, setCancelledNoticeDismissed] = useState(false);
  const room = useQuery({
    queryKey: ["room", roomCode],
    queryFn: () => matchRoomApi.get(roomCode),
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.matchStartedAt) return ROOM_POLL_MS;
      return 2000;
    },
  });
  const phase = room.data && user ? roomPhase(room.data, null, user.id) : null;
  const trackSetupAction = useMatchdayMetrics(room.isFetchedAfterMount && user ? room.data : undefined, phase);
  const gateNeeded = phase === "prematch" || phase === "in_play";
  const gate = useQuery({
    queryKey: ["gate", roomCode],
    queryFn: () => matchRoomApi.streamGate(roomCode),
    enabled: gateNeeded,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: gateNeeded ? ROOM_POLL_MS : false,
  });

  const opponentName =
    room.data && user
      ? fcMobilePlayerName(room.data.match.player1Id === user.id ? room.data.match.player2 : room.data.match.player1)
      : "Opponent";

  if (room.error && !room.data) {
    return (
      <ActionCard icon={AlertTriangle} title="Room unavailable">
        <p className="text-sm text-muted-foreground">{(room.error as Error).message}</p>
        <MobileButton disabled={room.isFetching} onClick={() => void room.refetch()}>Retry room</MobileButton>
        <MobileButton asChild tone="secondary">
          <Link href="/play">Back to Play</Link>
        </MobileButton>
      </ActionCard>
    );
  }
  if (!room.data || !user || !phase || !room.isFetchedAfterMount) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-48 w-full rounded-[2rem]" />
        <Skeleton className="h-64 w-full rounded-play" />
      </div>
    );
  }

  const r = room.data;

  return (
    <div className="pb-16 text-play-ink">
      <MatchBoard room={r} userId={user.id} phase={phase} />
      {room.isError && <p role="alert" className="mb-3 text-sm">Connection lost. Reconnecting to your match…</p>}
      <motion.div onClickCapture={trackSetupAction} key={phase === "confirm_score" ? "in_play" : phase} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <PhasePanel phase={phase} room={r} gate={gate.data ?? null} gateFailed={gate.isError} userId={user.id} />
      </motion.div>
      {canCancelUnstarted(phase) && (
        <div className="mt-4">
          <CancelMatchButton roomCode={r.roomCode} />
        </div>
      )}
      <OpponentCancelledDialog
        open={phase === "cancelled" && !cancelledNoticeDismissed}
        onOpenChange={(open) => {
          if (!open) setCancelledNoticeDismissed(true);
        }}
        opponentName={opponentName}
      />
      <MatchRoomChat roomCode={r.roomCode} currentUserId={user.id} />
    </div>
  );
}

export default function MatchRoomPage({ params }: { params: Promise<{ roomCode: string }> }) {
  const { roomCode } = use(params);
  return (
    <RequireAuth>
      <MatchRoomScreen key={roomCode} roomCode={roomCode} />
    </RequireAuth>
  );
}
