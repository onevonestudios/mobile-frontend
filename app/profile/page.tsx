"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, LogOut, Pencil } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { IgnInput } from "@/components/play/IgnInput";
import { OAuthReturnToast } from "@/components/play/OAuthReturnToast";
import { DevicePicker, ProfileSummary, StreamingCard } from "@/components/play/ProfileCards";
import { spring } from "@/components/play/PlayMotion";
import { Button, MobileButton } from "@/components/ui/button";
import { mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { FcMobileStatus, MobilePlatform } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { platformLabel } from "@/lib/format";
import { draftFcMobileName, validateFcMobileGametag } from "@/lib/play/playSteps";
import { STATUS_KEY } from "@/lib/play/queryKeys";

function ProfileEditor({ status, onClose }: { status: FcMobileStatus; onClose: () => void }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const savedPlatform = status.profile?.platform ?? null;
  const [platform, setPlatform] = useState<MobilePlatform | null>(savedPlatform);
  const [inGameName, setInGameName] = useState(draftFcMobileName(status));
  const save = useMutation({
    // Only send null when the player explicitly clears a saved device.
    mutationFn: () => fcMobileApi.saveProfile(platform === savedPlatform ? undefined : platform, inGameName.trim()),
    onSuccess: async (profile) => {
      queryClient.setQueryData<FcMobileStatus>(STATUS_KEY, (current) => current && { ...current, profile });
      toast.success("FC Mobile profile saved");
      await queryClient.invalidateQueries({ queryKey: STATUS_KEY });
      onClose();
      if (!status.profile) router.push("/play");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <motion.form
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={spring}
      onSubmit={(e) => {
        e.preventDefault();
        const error = validateFcMobileGametag(inGameName);
        if (error) {
          toast.error(error);
          return;
        }
        if (!save.isPending) save.mutate();
      }}
    >
      <fieldset disabled={save.isPending} className="min-w-0 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ign">In-game username (IGN)</Label>
          <IgnInput
            id="ign" required minLength={2} maxLength={50} autoCapitalize="none"
            spellCheck={false} aria-describedby="ign-hint" value={inGameName}
            onChange={(e) => setInGameName(e.target.value)} placeholder="Your FC Mobile username"
            className={mobileField}
          />
          <p id="ign-hint" className="text-xs leading-relaxed text-play-muted">
            Use your exact FC Mobile username. 2–50 characters, no spaces.
          </p>
        </div>
        <DevicePicker platform={platform} onChange={setPlatform} />
        <MobileButton type="submit" disabled={!inGameName.trim() || save.isPending} aria-busy={save.isPending}>
          {save.isPending ? <><Loader2 className="motion-safe:animate-spin" /> Saving…</> : status.profile ? "Save changes" : "Save and continue"}
        </MobileButton>
        {status.profile && (
          <MobileButton type="button" tone="secondary" onClick={onClose}>Cancel</MobileButton>
        )}
      </fieldset>
    </motion.form>
  );
}

function ProfileScreen() {
  const { user, logout } = useAuth();
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: fcMobileApi.status });
  const [edit, setEdit] = useState(false);
  const player = status.data;

  if (!player) {
    if (status.isError) {
      return <Button variant="outline" className="h-12 w-full rounded-full" onClick={() => void status.refetch()}>Couldn’t load profile. Retry</Button>;
    }
    return (
      <div className="space-y-3" role="status" aria-label="Loading profile">
        <Skeleton className="h-32 rounded-play" />
        <Skeleton className="h-32 rounded-[1.5rem]" />
        <Skeleton className="h-40 rounded-play" />
      </div>
    );
  }

  return (
    <div className="space-y-3 text-play-ink">
      <OAuthReturnToast />
      <ProfileSummary status={player} email={user?.email ?? ""} />
      <motion.section layout="position" transition={spring} className="rounded-play bg-white p-5">
        <h2 className="mb-3 text-lg font-bold tracking-tight">FC Mobile account</h2>
        {edit || !player.profile ? (
          <ProfileEditor status={player} onClose={() => setEdit(false)} />
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-play-muted">IGN · {platformLabel(player.profile.platform)}</p>
              <p className="mt-1 break-words text-base font-semibold">{player.profile.inGameName}</p>
            </div>
            <Button type="button" variant="outline" className="h-11 shrink-0 rounded-full" onClick={() => setEdit(true)}>
              <Pencil /> Edit
            </Button>
          </div>
        )}
      </motion.section>
      <motion.div layout="position" transition={spring}>
        <StreamingCard linked={player.streamLinked} />
        <Button variant="ghost" className="mt-3 h-12 w-full rounded-full font-semibold text-play-danger hover:bg-red-50 hover:text-red-800" onClick={() => void logout()}>
          <LogOut /> Sign out
        </Button>
      </motion.div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Suspense><ProfileScreen /></Suspense>
    </RequireAuth>
  );
}
