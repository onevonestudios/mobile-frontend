import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(value?: string | null, maxChars: number = 2) {
  const normalized = (value ?? "")
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ");

  const segments = normalized.split(/\s+/).filter(Boolean);

  if (segments.length === 0) {
    return "?";
  }

  if (segments.length === 1) {
    return segments[0].slice(0, maxChars).toUpperCase();
  }

  return segments
    .slice(0, maxChars)
    .map((segment) => segment.charAt(0).toUpperCase())
    .join("");
}
