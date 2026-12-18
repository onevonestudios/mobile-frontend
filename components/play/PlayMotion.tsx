"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

export const spring = { type: "spring", stiffness: 320, damping: 28 } as const;
const number = new Intl.NumberFormat("en-NG");

/** Start at the actual value. Only animate subsequent changes. */
export function Counter({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const count = useMotionValue(value);
  const text = useTransform(count, (n) => number.format(Math.round(n)));
  useEffect(() => {
    if (count.get() === value) return;
    const transition = animate(count, value, { duration: reduced ? 0 : 0.42, ease: "easeOut" });
    return () => transition.stop();
  }, [count, reduced, value]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** A balance change, not a checkout click, triggers the coin animation. */
export function BalanceCounter({ coins }: { coins: number }) {
  const reduced = useReducedMotion();
  const previous = useRef(coins);
  const coin = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = coins;
    if (reduced || before === coins) return;
    const flight = coin.current?.animate?.([
      { opacity: 0, transform: "translate(46px, -8px) rotate(90deg)" },
      { opacity: 1, transform: "translate(23px, -26px) rotate(45deg)" },
      { opacity: 0, transform: "translate(0, 0)" },
    ], { duration: 520, direction: coins > before ? "normal" : "reverse" });
    return () => flight?.cancel();
  }, [coins, reduced]);
  return (
    <span className="relative inline-block max-w-full">
      <Counter value={coins} />
      <span ref={coin} aria-hidden
        className="pointer-events-none absolute right-0 top-0 grid size-6 place-items-center rounded-full border-2 border-[#ffeaa2] bg-[#ffcc40] text-xs font-bold text-[#754210] opacity-0 shadow-sm"
      >
        ₦
      </span>
    </span>
  );
}

const illustrations = {
  cup: [190, 158],
  wallet: [100, 90],
  crown: [100, 80],
  jersey: [150, 138],
  mail: [138, 120],
  phone: [128, 112],
  ticket: [128, 112],
  whistle: [128, 112],
} as const;

export function PlayArt({ name, className }: { name: keyof typeof illustrations; className: string }) {
  const reduced = useReducedMotion();
  const [width, height] = illustrations[name];
  return (
    <motion.div
      aria-hidden
      className={className}
      initial={reduced ? false : { scale: 0.7, rotate: -14, y: 10 }}
      animate={{ scale: 1, rotate: 0, y: 0 }}
      transition={{ ...spring, damping: 16, delay: 0.08 }}
    >
      <Image src={`/play/${name}.svg`} width={width} height={height} className="h-auto w-full" alt="" loading="eager" />
    </motion.div>
  );
}
