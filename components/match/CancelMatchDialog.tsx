"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { MobileDialogContent } from "@/components/ui/mobile-dialog";
import { toast } from "@/components/ui/sonner";
import { matchRoomApi } from "@/lib/api/endpoints";

export function CancelMatchDialog({
  open,
  onOpenChange,
  roomCode,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomCode: string;
}) {
  const router = useRouter();
  const cancel = useMutation({
    mutationFn: () => matchRoomApi.cancel(roomCode),
    onSuccess: () => {
      toast.success("Match cancelled. Find a new opponent.");
      onOpenChange(false);
      router.push("/play");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <MobileDialogContent
        art="whistle" tone="peach" title="Cancel this match?"
        description="Kickoff hasn’t started. Ending this match lets you look for another opponent right away."
        actions={
          <>
            <MobileButton type="button" tone="danger" disabled={cancel.isPending}
              aria-busy={cancel.isPending} onClick={() => cancel.mutate()}>
              {cancel.isPending ? <><Loader2 className="motion-safe:animate-spin" /> Ending match…</> : "End match"}
            </MobileButton>
            <MobileButton type="button" tone="secondary" disabled={cancel.isPending} onClick={() => onOpenChange(false)}>
              Keep waiting
            </MobileButton>
          </>
        }
      />
    </Dialog>
  );
}

export function OpponentCancelledDialog({
  open,
  onOpenChange,
  opponentName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  opponentName: string;
}) {
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <MobileDialogContent
        art="whistle" tone="blue" title="Match cancelled"
        description={`${opponentName} cancelled before kickoff. You can find another opponent now.`}
        actions={
          <MobileButton type="button" onClick={() => {
            onOpenChange(false);
            router.push("/play");
          }}>
            Find a new match <ArrowRight />
          </MobileButton>
        }
      />
    </Dialog>
  );
}

export function CancelMatchButton({ roomCode }: { roomCode: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MobileButton
        type="button"
        tone="secondary"
        className="border-play-danger/20 text-play-danger hover:bg-red-50"
        onClick={() => setOpen(true)}
      >
        Cancel match
      </MobileButton>
      <CancelMatchDialog open={open} onOpenChange={setOpen} roomCode={roomCode} />
    </>
  );
}
