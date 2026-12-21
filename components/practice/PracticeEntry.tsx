"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MobileButton } from "@/components/ui/button";
import { pilotQuery } from "@/lib/practice/pilot";

export function PracticeEntry() {
  const query = useQuery(pilotQuery);
  if (query.isError || query.data?.eligible !== true) return null;
  return (
    <section className="space-y-3 rounded-play bg-play-lilac p-5 text-play-ink">
      <h2 className="text-lg font-bold tracking-tight">Private recording pilot</h2>
      <p className="text-sm">Practice with another invited player. No pass, points or prizes.</p>
      <MobileButton asChild tone="secondary">
        <Link href="/practice/recording">Open practice</Link>
      </MobileButton>
    </section>
  );
}
