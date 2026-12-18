import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

// Keep the existing Play tone names for cards and dialogs. See DESIGN.md.
const ink = "#1f2937";
const teal = "hsl(var(--primary))";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["Lexend", "sans-serif"],
        display: ["Lexend", "sans-serif"],
        heading: ["Lexend", "sans-serif"],
      },
      colors: {
        play: {
          canvas: "#f8fafc",
          ink,
          hover: `color-mix(in srgb, ${teal} 92%, black)`,
          muted: "#475569",
          link: "#006454",
          field: "#f1f5f9",
          mint: `color-mix(in srgb, ${teal} 38%, white)`,
          blue: "color-mix(in srgb, hsl(var(--accent-purple)) 26%, white)",
          peach: "color-mix(in srgb, hsl(var(--accent-coral)) 38%, white)",
          lilac: `color-mix(in srgb, ${teal} 15%, white)`,
          stat: "#14554c",
          rank: "#7e22ce",
          progress: "#b43b2c",
          active: ink,
          outline: teal,
          gold: "#ffe8ab",
          danger: "#94332e",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: teal,
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
          purple: "hsl(var(--accent-purple))",
          coral: "hsl(var(--accent-coral))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        surface: "hsl(var(--surface))",
      },
      borderRadius: {
        play: "1.75rem",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        pulse: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
      },
      transitionDuration: {
        "2000": "2000ms",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.25, 0.1, 0.25, 1)",
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        pulse: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        blink: "blink 1s ease-in-out infinite",
        "bounce-slow": "bounce 3s ease-in-out infinite",
        "bounce-slower": "bounce 4s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
