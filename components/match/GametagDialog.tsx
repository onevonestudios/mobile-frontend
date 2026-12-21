"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Pencil } from "lucide-react";
import { IgnInput } from "@/components/play/IgnInput";
import { MobileButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { MobileDialogContent } from "@/components/ui/mobile-dialog";
import { mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobileStatus } from "@/lib/api/types";
import { gametagDialogMode, savedFcMobileGametag, validateFcMobileGametag } from "@/lib/play/playSteps";
import { STATUS_KEY } from "@/lib/play/queryKeys";

const GAMETAG_MAX_LEN = 50;

export function SavedIgn({ name, onEdit }: { name: string; onEdit: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-play-field p-4">
      <div className="min-w-0">
        <p className="text-xs text-play-muted">Saved IGN</p>
        <p className="mt-1 text-lg font-bold tracking-tight [overflow-wrap:anywhere]">{name}</p>
      </div>
      <MobileButton type="button" tone="secondary" className="w-auto shrink-0" onClick={onEdit}>
        <Pencil /> Edit
      </MobileButton>
    </div>
  );
}

export function GametagDialog({
  open,
  onOpenChange,
  status,
  onConfirmed,
  editOnly = false,
}: {
  editOnly?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: FcMobileStatus | undefined;
  onConfirmed: (name: string) => void;
}) {
  const queryClient = useQueryClient();
  const current = savedFcMobileGametag(status);
  const [editRequested, setEditRequested] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mode = gametagDialogMode(status, editOnly || editRequested);
  const value = draft ?? current;

  const resetEditor = () => {
    setEditRequested(false);
    setDraft(null);
    setError(null);
  };

  const setOpen = (next: boolean) => {
    if (!next) resetEditor();
    onOpenChange(next);
  };

  const save = useMutation({
    mutationFn: () => fcMobileApi.saveProfile(undefined, value.trim()),
    onSuccess: async (saved) => {
      toast.success("In-game Username (IGN) saved");
      await queryClient.invalidateQueries({ queryKey: STATUS_KEY });
      onConfirmed(saved.inGameName);
      setOpen(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const showEditor = mode === "add" || mode === "edit";
  const handleSave = () => {
    if (save.isPending) return;
    const validationError = validateFcMobileGametag(value);
    if (validationError) {
      setError(validationError);
      return;
    }
    save.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <MobileDialogContent
        art="jersey" tone={showEditor ? "blue" : "mint"}
        title={mode === "add" ? "Add your IGN" : mode === "edit" ? "Edit your IGN" : "Confirm your IGN"}
        description={showEditor
          ? "Enter the name your opponent will see in the FC Mobile lobby."
          : "Check your in-game username. Only edit it if it’s changed."}
        actions={status && (showEditor ? (
          <>
            <MobileButton type="button" disabled={save.isPending} aria-busy={save.isPending} onClick={handleSave}>
              {save.isPending ? <><Loader2 className="motion-safe:animate-spin" /> Saving…</> : "Save IGN"}
            </MobileButton>
            {mode === "edit" && (
              <MobileButton type="button" tone="secondary" disabled={save.isPending} onClick={() => editOnly ? setOpen(false) : resetEditor()}>
                Cancel
              </MobileButton>
            )}
          </>
        ) : (
          <MobileButton type="button" onClick={() => {
            onConfirmed(current);
            setOpen(false);
          }}>
            <Check /> Yes, this is correct
          </MobileButton>
        ))}
      >
        {mode === "loading" ? (
          <div role="status" className="flex items-center justify-center gap-2 pb-5 text-sm text-play-muted">
            <Loader2 className="size-5 motion-safe:animate-spin" /> Loading your IGN…
          </div>
        ) : showEditor ? (
          <div className="space-y-2">
            <Label htmlFor="fc-mobile-gametag">In-game username (IGN)</Label>
            <IgnInput
              id="fc-mobile-gametag" autoFocus autoCapitalize="none" spellCheck={false}
              value={value} maxLength={GAMETAG_MAX_LEN} disabled={save.isPending}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
              }}
              className={mobileField} placeholder="Your IGN"
              aria-describedby="gametag-hint" aria-invalid={!!error}
            />
            <div className="flex items-center justify-between gap-3 px-1 text-xs text-play-muted">
              <p id="gametag-hint" role={error ? "alert" : undefined} className={error ? "text-play-danger" : undefined}>
                {error ?? "2–50 characters, no spaces."}
              </p>
              <span className="shrink-0 tabular-nums">{value.trim().length}/{GAMETAG_MAX_LEN}</span>
            </div>
          </div>
        ) : (
          <SavedIgn name={current} onEdit={() => setEditRequested(true)} />
        )}
      </MobileDialogContent>
    </Dialog>
  );
}
