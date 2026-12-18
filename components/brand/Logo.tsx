import { cn } from "@/lib/utils";

/** oneVone wordmark (same asset as the console site) with the FC Mobile tag. */
export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 min-w-0", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG wordmark, as on the console site */}
      <img src="/onevone-studios-logo.svg" alt="oneVone studios" className="h-7 w-auto object-contain" />
      <span className="rounded-full bg-accent-purple/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-accent-purple">
        FC Mobile
      </span>
    </div>
  );
}
