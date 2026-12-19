"use client";

import { use, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Radio, ShieldCheck, XCircle, Zap } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CancelMatchButton, OpponentCancelledDialog } from "@/components/match/CancelMatchDialog";
import { MatchRoomChat } from "@/components/match/MatchRoomChat";
import { MatchAward, MatchBoard } from "@/components/match/MatchBoard";
import { PrematchChecklist } from "@/components/match/PrematchChecklist";
import { ScoreInput } from "@/components/match/ScoreInput";
import { MobileButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoom, StreamGate } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { canCancelUnstarted, fcMobilePlayerName, roomPhase, scoreFor, toPlayerOrder, type RoomPhase } from "@/lib/play/playSteps";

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

function ScoreSubmit({
  room,
  userId,
  opponentName,
  submitLabel,
  onSubmit,
  pending,
}: {
  room: MatchRoom;
  userId: string;
  opponentName: string;
  submitLabel: string;
  onSubmit: (p1: number, p2: number) => void;
  pending: boolean;
}) {
  const [initialMine, initialTheirs] = scoreFor(userId, room, room.livePlayer1Score, room.livePlayer2Score);
  const [mine, setMine] = useState(initialMine);
  const [theirs, setTheirs] = useState(initialTheirs);
  return (
    <div className="space-y-4">
      <ScoreInput
        opponentName={opponentName}
        mine={mine}
        theirs={theirs}
        onChange={(m, t) => {
          setMine(m);
          setTheirs(t);
        }}
      />
      <MobileButton
        disabled={pending}
        onClick={() => {
          const [p1, p2] = toPlayerOrder(userId, room, mine, theirs);
          onSubmit(p1, p2);
        }}
      >
        {pending && <Loader2 className="motion-safe:animate-spin" />}
        {submitLabel}
      </MobileButton>
    </div>
  );
}

function PhasePanel({
  phase,
  room,
  gate,
  userId,
}: {
  phase: RoomPhase;
  room: MatchRoom;
  gate: StreamGate | null;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const code = room.roomCode;
  const isP1 = room.match.player1Id === userId;
  const opponent = isP1 ? room.match.player2 : room.match.player1;
  const opponentName = fcMobilePlayerName(opponent);

  const action = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["room", code] });
      void queryClient.invalidateQueries({ queryKey: ["gate", code] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
  const run = (fn: () => Promise<unknown>) => action.mutate(fn);

  switch (phase) {
    case "join":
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
            Join room
          </MobileButton>
        </ActionCard>
      );
    case "waiting_opponent":
      return (
        <ActionCard icon={Clock} title={`Waiting for ${opponentName}`}>
          <p className="text-sm text-muted-foreground font-medium">
            Decide in chat who will create the Head to Head match in FC Mobile. Once you both join this room, the host can share the match code.
          </p>
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-muted/40 border border-border/50 py-4 text-sm font-bold text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Opponent joining…
          </div>
        </ActionCard>
      );
    case "prematch":
      return <PrematchChecklist key={room.id} room={room} gate={gate} userId={userId} />;
    case "in_play":
      return (
        <ActionCard icon={Radio} title="Match in progress">
          <p className="text-sm text-muted-foreground font-medium">Play a live Head to Head. Enter the final score at full time.</p>
          <ScoreSubmit
            room={room}
            userId={userId}
            opponentName={opponentName}
            submitLabel="Submit final score"
            pending={action.isPending}
            onSubmit={(p1, p2) => run(() => matchRoomApi.end(code, p1, p2))}
          />
          <MobileButton
            tone="secondary"
            className="border-play-danger/20 text-play-danger hover:bg-red-50"
            onClick={() => run(() => matchRoomApi.reportDisconnect(code))}
            disabled={action.isPending || !!room.disconnectReportedAt}
          >
            <AlertTriangle className="mr-2 size-4" />
            {room.disconnectReportedAt ? "Disconnect reported" : "Report a disconnect"}
          </MobileButton>
        </ActionCard>
      );
    case "confirm_score":
      return (
        <ActionCard icon={CheckCircle2} title="Confirm the final score">
          <p className="text-sm text-muted-foreground font-medium">If you both agree, points land immediately.</p>
          <ScoreSubmit
            room={room}
            userId={userId}
            opponentName={opponentName}
            submitLabel="Confirm score"
            pending={action.isPending}
            onSubmit={(p1, p2) => run(() => matchRoomApi.confirmScore(code, p1, p2))}
          />
        </ActionCard>
      );
    case "awaiting_opponent_confirm":
      return (
        <ActionCard icon={Clock} title={`Waiting for ${opponentName}`}>
          <p className="text-sm text-muted-foreground font-medium">
            If they don’t confirm in time, the stream recording decides.
          </p>
        </ActionCard>
      );
    case "under_review":
      return (
        <ActionCard icon={ShieldCheck} title="Result under review">
          <p className="text-sm text-muted-foreground font-medium">
            The scores didn’t match. We’re checking the stream. Points land once it’s verified.
          </p>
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
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.matchStartedAt) return ROOM_POLL_MS;
      return 2000;
    },
  });
  const gateNeeded = !!room.data && !room.data.matchStartedAt && room.data.status !== "EXPIRED";
  const gate = useQuery({
    queryKey: ["gate", roomCode],
    queryFn: () => matchRoomApi.streamGate(roomCode),
    enabled: gateNeeded,
    refetchInterval: gateNeeded ? ROOM_POLL_MS : false,
  });

  const phase = room.data && user ? roomPhase(room.data, gate.data ?? null, user.id) : null;
  const opponentName =
    room.data && user
      ? fcMobilePlayerName(room.data.match.player1Id === user.id ? room.data.match.player2 : room.data.match.player1)
      : "Opponent";

  if (room.error) {
    return (
      <ActionCard icon={AlertTriangle} title="Room unavailable">
        <p className="text-sm text-muted-foreground">{(room.error as Error).message}</p>
        <MobileButton asChild tone="secondary">
          <Link href="/play">Back to Play</Link>
        </MobileButton>
      </ActionCard>
    );
  }
  if (!room.data || !user || !phase) {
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
      <motion.div key={phase} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        <PhasePanel phase={phase} room={r} gate={gate.data ?? null} userId={user.id} />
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
      <MatchRoomScreen roomCode={roomCode} />
    </RequireAuth>
  );
}
