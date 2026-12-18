"use client";

import type { ComponentProps, ReactNode } from "react";
import { PlayArt } from "@/components/play/PlayMotion";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog";

const tones = {
  mint: "bg-play-mint",
  blue: "bg-play-blue",
  peach: "bg-play-peach",
  lilac: "bg-play-lilac",
};

type HeaderProps = {
  art: ComponentProps<typeof PlayArt>["name"];
  tone: keyof typeof tones;
  title: ReactNode;
  description: ReactNode;
};

export function MobileDialogHeader({ art, tone, title, description }: HeaderProps) {
  return (
    <DialogHeader className={`${tones[tone]} items-center space-y-0 rounded-b-play px-5 pb-5 pt-3 sm:text-center`}>
      <PlayArt key={art} name={art} className="mb-1 w-24" />
      <DialogTitle className="text-balance text-2xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">
        {title}
      </DialogTitle>
      <DialogDescription className="pt-2 text-pretty text-[13px] leading-relaxed text-play-ink [overflow-wrap:anywhere]">
        {description}
      </DialogDescription>
    </DialogHeader>
  );
}

type MobileDialogProps = HeaderProps & Pick<ComponentProps<typeof DialogContent>, "onCloseAutoFocus" | "children"> & {
  actions: ReactNode;
};

/** Keep the Radix root and its open state in the feature; share the whole visible surface. */
export function MobileDialogContent({ children, actions, onCloseAutoFocus, ...header }: MobileDialogProps) {
  return (
    <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
      <MobileDialogHeader {...header} />
      {children && <div className="px-5 pt-4">{children}</div>}
      {actions && (
        <div className="play-dialog-actions z-10 flex flex-col gap-2 bg-white p-5">
          {actions}
        </div>
      )}
    </DialogContent>
  );
}
