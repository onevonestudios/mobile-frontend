"use client";

import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Mobile notifications use the same foreground pairs as Play actions. */
const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    position="top-center"
    className="toaster group z-[100]"
    visibleToasts={3}
    toastOptions={{
      classNames: {
        toast: "group toast group-[.toaster]:shadow-lg group-[.toaster]:border",
        description: "group-[.toast]:opacity-90",
        success:
          "group-[.toaster]:bg-primary group-[.toaster]:text-primary-foreground group-[.toaster]:border-primary",
        error: "group-[.toaster]:bg-play-danger group-[.toaster]:text-white group-[.toaster]:border-play-danger",
      },
    }}
    {...props}
  />
);

export { Toaster, toast };
