"use client";

import { useReducer, useRef, type ComponentPropsWithoutRef } from "react";
import Image from "next/image";
import { CircleHelp } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { MobileDialogContent } from "@/components/ui/mobile-dialog";
import { Input } from "@/components/ui/input";
import { ignGuideReducer } from "@/lib/play/ignGuide";
import { cn } from "@/lib/utils";

const screenshot = "/screenshot_johndoe.png";

export function IgnInput({ className, ...props }: ComponentPropsWithoutRef<"input">) {
  const input = useRef<HTMLInputElement>(null);
  const [guide, dispatch] = useReducer(ignGuideReducer, "unseen");
  const activate = () => dispatch("activate");

  return (
    <Dialog open={guide === "open"} onOpenChange={(open) => dispatch(open ? "help" : "dismiss")}>
      <div className="relative">
        <Input
          {...props}
          ref={input}
          onFocus={activate}
          onClick={activate}
          className={cn(className, "pr-12")}
        />
        <DialogTrigger asChild>
          <button
            type="button"
            aria-label="Where do I find my IGN?"
            className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-play-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CircleHelp className="size-5" />
          </button>
        </DialogTrigger>
      </div>

      <MobileDialogContent
        art="jersey" tone="lilac" title="Where to find your IGN"
        description="Open FC Mobile. On the home screen, look in the top-left corner, next to your club badge and above your XP bar."
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          input.current?.focus({ preventScroll: true });
        }}
        actions={
          <DialogClose asChild>
            <MobileButton type="button">Got it</MobileButton>
          </DialogClose>
        }
      >
        <figure className="overflow-hidden rounded-2xl bg-play-field">
          <div className="relative overflow-hidden">
            <Image
              src={screenshot}
              alt="FC Mobile home screen with Johndoe beside the club badge in the top-left corner."
              width={1280}
              height={592}
              unoptimized
              loading="eager"
              className="w-full h-auto"
            />
            <span aria-hidden="true" className="absolute left-[7%] top-[1%] h-[9%] w-[12%] rounded-sm ring-2 ring-yellow-300 shadow-[0_0_0_24rem_rgba(0,0,0,0.25)]" />
          </div>
          <figcaption className="relative flex flex-wrap items-center justify-center gap-3 p-3">
            {/* Magnify the badge and username from the same screenshot on small screens. */}
            <svg aria-hidden="true" viewBox="80 0 180 60" className="w-36 max-w-full rounded-lg">
              <image href={screenshot} width="1280" height="592" />
            </svg>
            <div className="text-center">
              <p className="text-xs font-medium text-play-muted">Example IGN</p>
              <p className="font-bold">Johndoe</p>
            </div>
          </figcaption>
        </figure>
        <p className="mt-3 text-center text-[13px] leading-relaxed text-play-muted">
          Enter your own username exactly as shown, including capital letters and symbols.
        </p>
      </MobileDialogContent>
    </Dialog>
  );
}
