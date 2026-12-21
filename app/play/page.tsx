"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, Phone, Swords, Ticket, UserRound } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DayPassSubscribeDialog } from "@/components/play/DayPassSubscribeDialog";
import { PhoneOnboardingDialog } from "@/components/play/PhoneOnboardingDialog";
import { OAuthReturnToast } from "@/components/play/OAuthReturnToast";
import { PlayDashboard } from "@/components/play/PlayDashboard";
import { PracticeEntry } from "@/components/practice/PracticeEntry";
import { Button, MobileButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobileStatus, QueueState } from "@/lib/api/types";
import { formatCoins } from "@/lib/format";
import { PRESENCE_POLL_MS, QUEUE_KEY, STATUS_KEY } from "@/lib/play/queryKeys";
import { nextPlayStep, playDestination } from "@/lib/play/playSteps";

const QUEUE_POLL_MS = 4000;

function SetupAction({ status }: { status: FcMobileStatus }) {
  const step = nextPlayStep(status);
  const [open, setOpen] = useState(false);
  if (step === "phone") {
    return (
      <>
        <MobileButton onClick={() => setOpen(true)}><Phone /> Add phone number</MobileButton>
        <PhoneOnboardingDialog open={open} onOpenChange={setOpen} currentPhone={status.phone} />
      </>
    );
  }
  if (step === "profile") {
    return (
      <MobileButton asChild>
        <Link href="/profile"><UserRound /> Set your FC Mobile IGN</Link>
      </MobileButton>
    );
  }
  return (
    <>
      <MobileButton onClick={() => setOpen(true)}>
        <Ticket /> Get today’s pass · {formatCoins(status.prices.dayPassCoins)}
      </MobileButton>
      <DayPassSubscribeDialog open={open} onOpenChange={setOpen} status={status} />
    </>
  );
}

function QueuePanel({ queue, loading }: { queue?: QueueState; loading: boolean }) {
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();
  const onQueue = async (state: QueueState) => {
    await queryClient.cancelQueries({ queryKey: QUEUE_KEY });
    queryClient.setQueryData(QUEUE_KEY, state);
  };
  const join = useMutation({
    mutationFn: fcMobileApi.joinQueue,
    onSuccess: onQueue,
    onError: (err: Error) => {
      toast.error(err.message);
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    },
  });
  const cancel = useMutation({
    mutationFn: fcMobileApi.cancelQueue,
    onSuccess: onQueue,
    onError: (err: Error) => {
      toast.error(err.message);
      void queryClient.invalidateQueries({ queryKey: QUEUE_KEY });
    },
  });

  return (
    <AnimatePresence initial={false} mode="wait">
      {queue?.state === "SEARCHING" ? (
        <motion.div
          key="searching"
          initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
          className="flex flex-wrap items-center gap-3 rounded-[1.5rem] bg-play-ink p-4 text-white"
        >
          <motion.svg
            viewBox="0 0 40 40" aria-hidden className="size-9"
            animate={{ rotate: reduced ? 0 : 360 }}
            transition={{ ease: "linear", repeat: reduced ? 0 : Infinity, duration: 2 }}
          >
            <circle cx="20" cy="20" r="19" fill="white" />
            <g className="fill-play-ink">
              <path d="M20 12L28 18L25 27H15L12 18Z" />
              {[0, 72, 144, 216, 288].map((angle) => (
                <path key={angle} transform={`rotate(${angle} 20 20)`} d="M14 3Q20 0 26 3L24 7L21 8V13H19V8L16 7Z" />
              ))}
            </g>
          </motion.svg>
          <div role="status" className="flex-1">
            <h2 className="text-sm font-semibold">Finding a rival…</h2>
            <p className="text-xs text-white/80">Keep this page open.</p>
          </div>
          <Button
            aria-label="Cancel search"
            className="h-11 rounded-full bg-white/15 text-white hover:bg-white/25"
            onClick={() => cancel.mutate()} disabled={cancel.isPending}
          >
            Cancel
          </Button>
        </motion.div>
      ) : (
        <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
          <MobileButton onClick={() => join.mutate()} disabled={join.isPending || loading}>
            {join.isPending || loading ? <Loader2 className="motion-safe:animate-spin" /> : <Swords />}
            Find Match
          </MobileButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading Play" role="status">
      <Skeleton className="h-52 rounded-play" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-40 rounded-[1.5rem]" />
        <Skeleton className="h-40 rounded-[1.5rem]" />
      </div>
      <Skeleton className="h-14 rounded-full" />
    </div>
  );
}

function PlayScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const retryRoom = useMutation({
    mutationFn: fcMobileApi.retryRoom,
    onSuccess: async (state) => {
      await queryClient.cancelQueries({ queryKey: QUEUE_KEY });
      queryClient.setQueryData(QUEUE_KEY, state);
    },
  });
  const status = useQuery({
    queryKey: STATUS_KEY,
    queryFn: fcMobileApi.status,
    refetchInterval: PRESENCE_POLL_MS,
  });
  const queue = useQuery({
    queryKey: QUEUE_KEY,
    queryFn: fcMobileApi.pollQueue,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    refetchInterval: (q) => (q.state.data?.state === "IDLE" ? false : QUEUE_POLL_MS),
    refetchIntervalInBackground: true,
  });
  const resume = useQuery({
    queryKey: ["fc-mobile", "resume"],
    queryFn: fcMobileApi.resume,
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
  });
  // A cached pairing can outlive the room, particularly after submitting a score.
  const { matched, active, pending } = playDestination(
    queue.isFetchedAfterMount && queue.isSuccess ? queue.data : undefined,
    resume.isFetchedAfterMount && resume.isSuccess ? resume.data : undefined,
  );
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!resume.isFetchedAfterMount || !active || opened.current === active) return;
    opened.current = active;
    router.replace(`/match/${encodeURIComponent(active)}`);
  }, [active, resume.isFetchedAfterMount, router]);

  if (!resume.isFetchedAfterMount) return <DashboardSkeleton />;
  if (active && !matched?.roomCode) {
    return <MobileButton asChild><Link href={`/match/${encodeURIComponent(active)}`}>Resume match</Link></MobileButton>;
  }

  if (matched) {
    return (
      <motion.section
        initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}
        className="rounded-play bg-play-mint p-6 text-center text-play-ink"
      >
        <p role="status" className="font-medium">Match found</p>
        <h1 className="my-6 flex items-center justify-center gap-3 text-lg font-bold">
          <motion.span initial={{ x: -30 }} animate={{ x: 0 }}>You</motion.span>
          <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="rounded-full bg-white/60 p-3 text-sm">VS</motion.span>
          <motion.span className="truncate" initial={{ x: 30 }} animate={{ x: 0 }}>{matched.opponent.displayName || "Opponent"}</motion.span>
        </h1>
        {matched.roomCode ? (
          <MobileButton asChild><Link href={`/match/${encodeURIComponent(matched.roomCode)}`}>Enter the room</Link></MobileButton>
        ) : (
          <div className="space-y-4">
            {retryRoom.isError || queue.isError ? (
              <p role="alert" className="text-sm">Couldn’t open the room. Try again in a moment.</p>
            ) : (
              <p role="status" className="text-sm">We’re waiting for your room. Retrying keeps the same opponent.</p>
            )}
            <MobileButton disabled={retryRoom.isPending} onClick={() => retryRoom.mutate()}>
              {retryRoom.isPending ? <><Loader2 className="motion-safe:animate-spin" /> Opening room…</> : "Retry opening room"}
            </MobileButton>
          </div>
        )}
      </motion.section>
    );
  }
  if (!status.data) {
    return status.isError ? (
      <MobileButton onClick={() => void status.refetch()}>Couldn’t load Play. Retry</MobileButton>
    ) : <DashboardSkeleton />;
  }

  const step = nextPlayStep(status.data);
  return (
    <>
      <OAuthReturnToast />
      {pending && (
        <MobileButton asChild tone="secondary" className="mb-3">
          <Link href={`/match/${encodeURIComponent(pending)}`}>View pending result</Link>
        </MobileButton>
      )}
      <PlayDashboard status={status.data}>
        {queue.isError || resume.isError ? (
          <MobileButton disabled={queue.isFetching || resume.isFetching} onClick={() => {
            void queue.refetch();
            void resume.refetch();
          }}>Retry checking for a match</MobileButton>
        ) : step === "ready" || queue.data?.state === "SEARCHING" ? (
          <QueuePanel queue={queue.data} loading={!queue.isFetchedAfterMount} />
        ) : <SetupAction key={step} status={status.data} />}
      </PlayDashboard>
      <PracticeEntry />
      {(step === "pass" || step === "ready") && (
        <p className="mt-4 text-sm text-play-muted">
          After pairing, one player must go live on Twitch or YouTube before kickoff. Set it up in the room. The match is recorded for AI score verification.
        </p>
      )}
    </>
  );
}

export default function PlayPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RequireAuth><PlayScreen /></RequireAuth>
    </Suspense>
  );
}
