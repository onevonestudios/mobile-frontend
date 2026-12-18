type GuideState = "unseen" | "open" | "dismissed";
type GuideAction = "activate" | "help" | "dismiss";

/** Restoring input focus after dismissal must not reopen the guide. */
export function ignGuideReducer(state: GuideState, action: GuideAction): GuideState {
  if (action === "dismiss") return "dismissed";
  if (action === "help" || state === "unseen") return "open";
  return state;
}
