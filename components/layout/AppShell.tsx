"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { Gamepad2, Home, LogIn, Trophy, UserRound, UserRoundPlus, Wallet } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/utils";

const MAIN = [
  { href: "/", label: "Home", icon: Home },
  { href: "/leaderboard", label: "Ranks", icon: Trophy },
  { href: "/play", label: "Play", icon: Gamepad2 },
];
const ACCOUNT = [
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/profile", label: "Profile", icon: UserRound },
];
const GUEST = [
  { href: "/login", label: "Sign in", icon: LogIn },
  { href: "/register", label: "Sign up", icon: UserRoundPlus },
];

export function MobileNav({ pathname, signedIn }: { pathname: string; signedIn: boolean }) {
  const reduced = useReducedMotion();
  const current = pathname.startsWith("/match/") ? "/play" : pathname;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-4 pb-[calc(12px+env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center rounded-full border border-black/5 bg-white/95 p-1.5 shadow-[0_5px_28px] shadow-play-ink/[0.13] backdrop-blur-xl">
        {[...MAIN, ...(signedIn ? ACCOUNT : GUEST)].map(({ href, label, icon: Icon }) => {
          const active = current === href;
          const play = href === "/play";
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative isolate flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold text-play-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active && "text-play-link",
                play && "mx-auto w-full max-w-[58px] bg-play-ink text-white",
              )}
            >
              {active && (
                <motion.span
                  layoutId={reduced ? undefined : "active-mobile-tab"}
                  transition={{ type: "spring", stiffness: 410, damping: 33 }}
                  className={cn("absolute inset-0 -z-10 rounded-full bg-play-lilac", play && "bg-play-active ring-2 ring-play-outline")}
                />
              )}
              <Icon aria-hidden className={cn("size-5", play && "size-6", active && "stroke-[2.5]")} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, ready } = useAuth();
  const signedIn = ready && !!user;
  const initial = user?.profile?.displayName?.trim().charAt(0).toUpperCase();

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-play-canvas">
        <header className="sticky top-0 z-30 bg-play-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-md items-center justify-between gap-2 px-4">
            <Link href="/" aria-label="oneVone home"><Logo /></Link>
            {signedIn ? (
              <Link
                href="/profile"
                aria-label="Your account"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-play-lilac font-bold text-play-ink"
              >
                {initial || <UserRound className="size-5" />}
              </Link>
            ) : ready && (pathname === "/" || pathname === "/leaderboard") && (
              <Button asChild className="h-11 rounded-full text-xs font-semibold">
                <Link href="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-md flex-1 px-4 pb-[calc(108px+env(safe-area-inset-bottom))] pt-3">
          {children}
        </main>
        <MobileNav pathname={pathname} signedIn={signedIn} />
      </div>
    </MotionConfig>
  );
}
