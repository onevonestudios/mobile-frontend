"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Challenge, PracticeRoom } from "@/components/practice/PracticeRoom";
import { MobileButton } from "@/components/ui/button";
import { pilotQuery, updatePilot, type Command } from "@/lib/practice/pilot";

function Practice() {
  const client = useQueryClient();
  const [challenge, setChallenge] = useState<string>();
  const query = useQuery({
    ...pilotQuery,
    refetchOnWindowFocus: "always",
    refetchInterval: ({ state }) => {
      const data = state.data;
      return data?.eligible && !["IDLE", "SUBMITTED"].includes(data.state) ? 4000 : false;
    },
  });
  const session = query.data;
  const refresh = () => { void query.refetch(); };
  const mutation = useMutation({
    mutationFn: (command: Command) => updatePilot(command, session?.sessionId),
    onSuccess: async data => {
      await client.cancelQueries({ queryKey: pilotQuery.queryKey });
      client.setQueryData(pilotQuery.queryKey, data);
    },
    onError: refresh,
    gcTime: 0,
    retry: false,
  });

  // Never expose the lobby or account page mid-capture when the other player ends the match.
  if (challenge) return <Challenge code={challenge} close={() => { setChallenge(undefined); refresh(); }} />;

  return (
    <div className="space-y-3 text-sm leading-relaxed text-play-ink">
      <header className="space-y-2 rounded-play bg-play-mint p-5">
        <h1 className="text-2xl font-bold leading-tight tracking-tight">Private practice</h1>
        <p>No pass, points, qualification or prizes.</p>
      </header>
      <section className="space-y-3 rounded-play bg-white p-5">
        {query.isPending ? <p role="status">Checking invitation…</p> : session?.eligible ? (
          <>
            {session.opponent && <p className="break-words font-semibold">Playing {session.opponent}</p>}
            <PracticeRoom key={session.sessionId} session={session} pending={mutation.isPending}
              send={mutation.mutate} refresh={refresh} showChallenge={setChallenge} />
            {mutation.isError && <p role="alert">Couldn’t confirm that action. Check your practice status and try again.</p>}
            {session.state !== "IDLE" && (
              <MobileButton tone="secondary" disabled={mutation.isPending} aria-busy={mutation.isPending}
                onClick={() => mutation.mutate({ action: "leave" })}>Leave without penalty</MobileButton>
            )}
          </>
        ) : !query.isError && <p>Practice is invitation only.</p>}
        {query.isError && (
          <>
            <p role="alert">Couldn’t refresh practice. Check your connection.</p>
            <MobileButton tone="secondary" disabled={query.isFetching} aria-busy={query.isFetching}
              onClick={refresh}>Retry</MobileButton>
          </>
        )}
        {(!session?.eligible || ["IDLE", "ENDED", "SUBMITTED"].includes(session.state)) && (
          <MobileButton asChild tone="secondary"><Link href="/play">Back to Play</Link></MobileButton>
        )}
      </section>
    </div>
  );
}

export default function PracticePage() {
  return <RequireAuth><Practice /></RequireAuth>;
}
