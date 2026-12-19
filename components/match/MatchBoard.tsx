"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { Shirt } from "lucide-react";
import { PlayArt, spring } from "@/components/play/PlayMotion";
import { fcMobileApi } from "@/lib/api/endpoints";
import type { MatchRoom, RecentMatch } from "@/lib/api/types";
import { fcMobilePlayerName, phaseKicker, scoreFor, type RoomPhase } from "@/lib/play/playSteps";
import { recentMatchesKey, STATUS_KEY } from "@/lib/play/queryKeys";
import { cn } from "@/lib/utils";

function Player({ name, kit, mine }: { name: string; kit?: string | null; mine: boolean }) {
  return (
    <motion.div
      initial={{ x: mine ? -28 : 28, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={spring}
      className="flex min-w-0 flex-col items-center"
    >
      <div className="mb-2 grid size-14 place-items-center rounded-[1.25rem] bg-white/65">
        <Shirt className="size-9 drop-shadow-sm" strokeWidth={1.4} fill={kit || (mine ? "#79cf85" : "#ff995d")} />
      </div>
      <p className="w-full truncate text-sm font-bold" title={name}>{name}</p>
      <p className="text-xs">{mine ? "You" : "Rival"}</p>
    </motion.div>
  );
}

export function MatchBoard({ room, userId, phase }: { room: MatchRoom; userId: string; phase: RoomPhase }) {
  const { match } = room;
  const first = match.player1Id === userId;
  const beforeKickoff = !room.matchStartedAt && !match.result;
  const [mine, theirs] = scoreFor(userId, room,
    match.result?.player1Score ?? room.livePlayer1Score,
    match.result?.player2Score ?? room.livePlayer2Score,
  );
  return (
    <section className={cn("mb-4 overflow-hidden rounded-play p-5", phase === "in_play" ? "bg-play-mint" : "bg-play-blue")}>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-bold tracking-tight">{phaseKicker(phase)} · FC Mobile</h1>
        <span className="rounded-full bg-white/60 px-3 py-1 font-mono text-xs font-semibold">Room: {room.roomCode}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
        <Player mine name={fcMobilePlayerName(first ? match.player1 : match.player2)} kit={first ? room.player1KitColor : room.player2KitColor} />
        <motion.p
          key={beforeKickoff ? "vs" : `${mine}:${theirs}`} initial={{ scale: 0.8 }} animate={{ scale: 1 }}
          transition={{ ...spring, damping: 17 }} aria-live="polite"
          className={cn("mb-5 font-bold tracking-tight", beforeKickoff ? "rounded-full bg-play-ink p-3 text-sm text-white" : "text-[clamp(1.75rem,9vw,2.5rem)] tabular-nums")}
        >
          {beforeKickoff ? "VS" : room.matchEndedAt && phase !== "finished" ? "FT" : `${mine} – ${theirs}`}
        </motion.p>
        <Player mine={false} name={fcMobilePlayerName(first ? match.player2 : match.player1)} kit={first ? room.player2KitColor : room.player1KitColor} />
      </div>
    </section>
  );
}

export function AwardBadge({ result }: { result: RecentMatch }) {
  const reduced = useReducedMotion();
  const won = result.goalsFor > result.goalsAgainst;
  return (
    <div role="status" className={cn("relative mb-4 overflow-hidden rounded-play py-5 text-center", won ? "bg-play-mint" : "bg-white")}>
      {won && (
        <>
          {!reduced && Array.from({ length: 12 }, (_, i) => (
            <motion.span key={i} aria-hidden
              className="absolute left-1/2 top-1/3 h-3 w-1.5 rounded-sm"
              style={{ background: ["#f68c44", "#4175d7", "#8752c8", "#fff"][i % 4] }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{
                opacity: [0, 1, 1, 0], scale: [0, 1, 1, 0.6], rotate: 80 * (i + 1),
                x: (i % 2 ? 1 : -1) * (52 + i * 7), y: [0, -50 + i * 4, 75],
              }}
              transition={{ duration: 0.85, delay: i * 0.025 }}
            />
          ))}
          <PlayArt name="cup" className="mx-auto w-28" />
        </>
      )}
      <h2 className="text-2xl font-bold tracking-tight">{won ? "You won!" : result.goalsFor === result.goalsAgainst ? "Draw" : "You lost"}</h2>
      <motion.p initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring}
        className="mt-2 inline-block rounded-full bg-play-ink px-4 py-2 text-sm font-semibold text-white">
        {result.points > 0 && "+"}{result.points} {result.points === 1 ? "point" : "points"}
      </motion.p>
    </div>
  );
}

export function MatchAward({ room, userId }: { room: MatchRoom; userId: string }) {
  const queryClient = useQueryClient();
  const { match } = room;
  const [mine, theirs] = scoreFor(userId, room, match.result?.player1Score ?? 0, match.result?.player2Score ?? 0);
  // A room can finish before the points listener commits, or with no contest.
  const { data: award } = useQuery({
    queryKey: [...recentMatchesKey(userId), match.id, mine, theirs],
    queryFn: async () => {
      const history = await fcMobileApi.recentMatches();
      return history.find((item) =>
        item.matchId === match.id && item.goalsFor === mine && item.goalsAgainst === theirs
      ) ?? null;
    },
    enabled: !!match.result,
    refetchOnMount: "always",
    refetchInterval: (query) => {
      return query.state.data || query.state.dataUpdateCount >= 3 || query.state.error ? false : 2000;
    },
  });
  useEffect(() => {
    if (!award) return;
    void queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    void queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
  }, [award, queryClient]);
  if (!match.result) return <h2 className="mb-4 text-center text-lg font-bold">Match finished</h2>;
  if (award) return <AwardBadge result={award} />;
  return (
    <h2 className="mb-4 text-center text-xl font-bold">
      {mine > theirs ? "You won" : mine < theirs ? "You lost" : "Draw"}
    </h2>
  );
}
