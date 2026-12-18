# Play · FC Mobile design system

Scope: `mobile-frontend/` only. This is the reference for contributors and AI agents. The console shares backend services, not the mobile visual design. Use the implemented components as the source of truth. Update this guide with any change to their contract.

## Build a screen

Start with [Landing](components/play/Landing.tsx), [PlayDashboard](components/play/PlayDashboard.tsx), [AuthCard](components/auth/AuthCard.tsx) or [ProfileCards](components/play/ProfileCards.tsx). Each screen should make the next action obvious, even without animation.

1. Let [AppShell](components/layout/AppShell.tsx) own the header, navigation and safe areas. Use one `max-w-md` column even on desktop. Never add a second page frame.
2. Start with one illustrated hero or a compact heading. Put the most important action near the information that explains it. Pair related stats in a two-column grid; stack longer content.
3. Use `space-y-3` or `gap-3` between cards, `p-5` for major surfaces and `p-3` or `p-4` inside tiles. Choose `rounded-play` (28px) for cards, `rounded-2xl` (24px in this app) for inset panels/fields and `rounded-full` for actions. Reserve prominent shadows for floating layers.
4. Use Lexend, sentence case and concrete verbs. One `h1` per page. Titles: `text-2xl font-bold tracking-tight leading-tight`; sections: `text-lg font-bold tracking-tight`; body: `text-sm` or `text-[13px] leading-relaxed`; supporting labels: `text-xs font-medium`. Use `tabular-nums` for moving figures. Wrap names, amounts and instructions instead of hiding meaningful content.

## oneVone palette

The oneVone palette is the default on every mobile route and dialog, including before sign-in. No URL flag or page wrapper is required. [Global CSS](app/globals.css) defines the base brand colors. [Tailwind](tailwind.config.ts) derives the shared `play` tokens from them. Use complete utility names such as `bg-play-mint`, never `bg-play-${tone}`. Keep raw colors in the tokens or illustrations, except for external services that cannot inherit app styles.

- Use `canvas` (#F8FAFC), white cards and `field` (#F1F5F9) inputs. Use slate `ink` (#1F2937), `muted` (#475569) for supporting text and underlined `link` for inline links.
- Primary actions are teal (#00D1A7) with slate labels, including on hover. Use `MobileButton` rather than overriding its colors. Reserve white labels for solid `ink` and `danger`. The Play tab uses `active` slate with a teal `outline`; keyboard focus uses the darker `ring`.
- The existing card and dialog tone names are stable. `mint` is soft teal (38% teal) for heroes and wins. `blue` is now soft purple (26% purple) for identity and daily stats. `peach` is soft coral (38% coral) for monthly prizes and decisions. `lilac` is pale teal (15% teal) for wallets, help and secondary information. All mix with white.
- Use `stat` for dark teal labels, `rank` for purple rank graphics, `progress` for coral progress and `gold` for small reward accents. Pair status colors with words or icons. Check 4.5:1 contrast for normal text and 3:1 for focus indicators.

## Controls and overlays

- [MobileButton](components/ui/button.tsx): primary by default, 56px minimum; `tone="secondary"` for 48px alternatives; `tone="danger"` for destructive confirmation. Use `asChild` with `Link` for navigation. Set `type="button"` for actions inside forms and `type="submit"` to submit. Disable duplicate submits, set `aria-busy` and keep an accessible label.
- [Input and mobileField](components/ui/input.tsx): 56px field with a visible `Label`, appropriate keyboard/autofill hints and visible focus. Associate hints and errors with `aria-describedby`; mark invalid fields and announce errors. Use [IgnInput](components/play/IgnInput.tsx) for usernames and [PhoneField](components/play/PhoneOnboardingDialog.tsx) for Nigerian phone numbers.
- [MobileDialogContent](components/ui/mobile-dialog.tsx) is the only feature-facing dialog surface. Use the Radix `Dialog` root. Features supply `art`, `tone`, `title`, `description`, optional body and `actions`. The shared surface owns dismissal, focus, safe-area sizing, scrolling, sticky actions and motion. Preserve explicit focus return for nested help. Do not copy console gradients, translucent panels or uppercase buttons.

```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <MobileDialogContent
    art="ticket" tone="mint" title="Today’s match pass"
    description="Play unlimited matches until midnight in Lagos."
    actions={<DialogClose asChild><MobileButton type="button">Got it</MobileButton></DialogClose>}
  >
    <PassSummary price={price} balance={balance} />
  </MobileDialogContent>
</Dialog>
```

## Illustration and motion

Use [PlayMotion](components/play/PlayMotion.tsx). `PlayArt` is decorative: important information must also appear in text. Use `cup` or `crown` for prizes, `wallet` for coins, `ticket` for passes, `jersey` for identity, `phone` or `mail` for account steps and `whistle` for match endings. Register original SVGs in `public/play/` with their actual viewBox dimensions. Use Lucide for small functional icons.

- Reuse `spring` for layout changes. Keep entrances small (8–12px), stagger related items by about 50ms and use a subtle press scale. Never delay input for a transition.
- Dialog entry and exit live in [globals.css](app/globals.css). Do not animate the same transform twice. CSS movement uses `motion-safe:` or `prefers-reduced-motion: no-preference`; guard custom motion with `useReducedMotion()`. Provide a readable static final state.
- `Counter` starts at the actual number. `BalanceCounter` reacts to confirmed balance changes, never payment clicks. Format pricing and rankings with [format.ts](lib/format.ts). Never substitute sample data for a pending response.

## Acceptance checks

Check 320px and 390px widths, short landscape heights, long names and amounts, keyboard/close focus, reduced motion, loading, empty, error and pending states. Keep interactive targets at least 44px. Verify a saved IGN can be confirmed without resubmitting it and a dismissed help guide returns focus to the input.

Add component and behavior tests under `lib/` using `bun:test` and React server rendering. Run `bun test lib`, `bun run typecheck` and `bun run lint` from this directory. ESLint blocks direct dialog surfaces in feature files. Update [the changelog](../CHANGELOG.md) and the [mobile design](../.cursor/rules/mobile-design.mdc) and [dialog](../.cursor/rules/mobile-dialogs.mdc) rules when conventions change.
