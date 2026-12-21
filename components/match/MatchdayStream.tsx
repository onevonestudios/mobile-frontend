"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StreamLinkButtons } from "@/components/play/StreamLinkButtons";
import { MobileButton } from "@/components/ui/button";
import { authApi, matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoom, StreamGate, StreamPlatform } from "@/lib/api/types";
import { linkedChannels } from "@/lib/match/quickPrematch";

type Props = {
  room: MatchRoom;
  userId: string;
  gate: StreamGate | null;
  failed: boolean;
  inPlay?: boolean;
};

export function MatchdayStream({ room, userId, gate, failed, inPlay }: Props) {
  const client = useQueryClient();
  const code = room.roomCode;
  const channels = useQuery({
    queryKey: ["stream-channels", userId],
    queryFn: async () => linkedChannels(await authApi.me()),
    enabled: !gate?.atLeastOneLive,
    refetchOnMount: "always",
  });
  const activate = useMutation({
    mutationFn: (platform: StreamPlatform) => matchRoomApi.activateStream(code, platform),
    onSuccess: () => client.invalidateQueries({ queryKey: ["gate", code] }),
  });
  return (
    <section className="space-y-3 rounded-2xl bg-play-lilac p-4 text-sm">
      <StreamOptions gate={gate} failed={failed} inPlay={inPlay} isP1={userId === room.match.player1Id}
        channels={channels.data ?? []} code={code} pending={activate.isPending} activate={activate.mutate} />
      {channels.isError && !gate?.atLeastOneLive && <p role="alert">Couldn’t load linked channels. Reconnect your account.</p>}
      {activate.isError && !gate?.atLeastOneLive && <p role="alert">{activate.error.message}</p>}
    </section>
  );
}

function StreamOptions({ gate, failed, inPlay, isP1, channels, pending, activate, code }: Omit<Props, "room" | "userId"> & {
  isP1: boolean;
  channels: StreamPlatform[];
  pending: boolean;
  activate: (platform: StreamPlatform) => void;
  code: string;
}) {
  if (failed || !gate) {
    return <p role="status">{failed ? "Stream status unavailable. Reconnecting…" : "Checking streams…"}</p>;
  }
  const mine = isP1 ? gate.player1 : gate.player2;
  const rival = isP1 ? gate.player2 : gate.player1;
  if (gate.atLeastOneLive) {
    return <p role="status" className="font-semibold">
      {mine.isLive && rival.isLive ? "Both streams verified live" : mine.isLive
        ? "Your stream is verified live. Keep streaming through full time."
        : "Your opponent’s stream is verified live."}
    </p>;
  }
  if (gate.providerError) return <p role="status">Streaming provider unavailable. We’ll check again automatically.</p>;
  return (
    <>
      <p role="status" className="font-semibold">
        {gate.atLeastOneActivated
          ? [mine.activated && "Your stream is offline", rival.activated && "Opponent’s stream is offline"].filter(Boolean).join(" · ")
          : "One player needs to stream"}
      </p>
      <p>{mine.activated ? "Start or resume your broadcast. We check automatically." :
        "Either player can volunteer. We check automatically and record the match for score review."}</p>
      <p>Use game-only capture after hiding the invite and lobby. Check that you’re still live after switching apps.</p>
      <details>
        <summary className="min-h-11 cursor-pointer py-3 font-semibold text-play-link underline">
          {mine.activated ? "Reconnect my channel" : "I’ll stream"}
        </summary>
        <div className="space-y-3">
          <p>Choose your channel for this match. Only you can start the broadcast.</p>
          {channels.map(platform => {
            if (inPlay && mine.platform && mine.platform !== platform) return null;
            const label = platform === "TWITCH" ? "Twitch" : "YouTube";
            return (
              <MobileButton type="button" tone="secondary" key={platform} aria-busy={pending} disabled={pending}
                onClick={() => activate(platform)}>
                {mine.platform === platform ? `Reconnect ${label}` : `Use my ${label}`}
              </MobileButton>
            );
          })}
          <p className="font-semibold">Link or reconnect a channel</p>
          <StreamLinkButtons returnPath={`/match/${encodeURIComponent(code)}`} />
        </div>
      </details>
    </>
  );
}
