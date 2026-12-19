import { useState, useSyncExternalStore } from "react";
import { Copy, ExternalLink, Send } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MobileLobbyAction } from "@/lib/api/types";
import { type fcLobby, validMatchCode, validMatchUrl } from "@/lib/match/fcLobby";

import { FC_MOBILE_STORES, fcMobileStore } from "@/lib/match/fcMobileStore";

const subscribe = () => () => {};

function OpenGame() {
  const store = useSyncExternalStore(
    subscribe,
    () => fcMobileStore(navigator.userAgent, navigator.maxTouchPoints),
    () => FC_MOBILE_STORES.fallback,
  );
  return (
    <div className="space-y-1">
      <MobileButton asChild tone="secondary">
        <a href={store} target="_blank" rel="noopener noreferrer">
          Open FC Mobile <ExternalLink aria-hidden="true" size={16} />
        </a>
      </MobileButton>
      <p className="text-xs">{store === FC_MOBILE_STORES.android
        ? "Tap Play in Google Play."
        : store === FC_MOBILE_STORES.ios ? "Tap Open in the App Store." : "On the store page, tap Open or Play."} Your match room stays here.</p>
    </div>
  );
}

type Props = {
  lobby: ReturnType<typeof fcLobby>;
  roomCode: string;
  verification?: string | null;
  pending: boolean;
  send: (action: MobileLobbyAction) => void;
  copy: (text: string, message: string) => void;
};

export function MatchCodeStep({ lobby, roomCode, verification, pending, send, copy }: Props) {
  const { claimed, host, mine, opponent, ready, revision, code, url, takeoverInSeconds } = lobby;
  const [draft, setDraft] = useState("");
  const [link, setLink] = useState("");
  const [replace, setReplace] = useState(false);
  const invalid = !!draft.trim() && !validMatchCode(draft, roomCode, verification);
  const badLink = !!link.trim() && !validMatchUrl(link.trim());
  const valid = !!(draft.trim() || link.trim()) && !invalid && !badLink;
  const shared = !!(code || url);
  return (
    <div className="space-y-3 px-4 pb-5 text-sm text-play-muted">
      <p>Keep the invite private. Hide this screen and the FC Mobile lobby before going live.</p>
      <OpenGame />
      {!claimed ? (
        <>
          <p>Either player can host a Head to Head match. VS Attack does not count. To join instead, wait here for your opponent.</p>
          <MobileButton type="button" disabled={pending} aria-busy={pending} onClick={() => send({ action: "claim", revision })}>
            I’ll host
          </MobileButton>
        </>
      ) : !host && !shared && <p role="status">Your opponent is hosting. Waiting for their invite…</p>}
      {claimed && !shared && takeoverInSeconds !== null && (
        host ? (
          <p className="text-xs">{takeoverInSeconds > 0
            ? `Share your invite within ${takeoverInSeconds}s before your opponent can take over.`
            : "Your opponent can take over until you share an invite."}</p>
        ) : takeoverInSeconds > 0 ? (
          <p className="text-xs">You can take over hosting in {takeoverInSeconds}s if no invite arrives.</p>
        ) : (
          <MobileButton type="button" disabled={pending} aria-busy={pending}
            onClick={() => send({ action: "takeover", revision })}>
            Take over hosting
          </MobileButton>
        )
      )}
      {claimed && !shared && takeoverInSeconds === null && lobby.expiresAt && (
        <p className="text-xs">Hosting claim expires at <time dateTime={lobby.expiresAt}>{new Date(lobby.expiresAt).toLocaleTimeString()}</time> unless an invite is shared.</p>
      )}
      {claimed && shared && !replace && (
        <>
          <div className="space-y-2 rounded-2xl bg-play-blue p-4 text-play-ink">
            <p>{host ? "You’re hosting" : "Join your opponent in FC Mobile"}</p>
            {code && (
              <div className="flex items-center justify-between gap-2">
                <strong className="break-all font-mono text-2xl">{code}</strong>
                <button type="button" className="flex min-h-11 shrink-0 items-center gap-1 font-semibold" onClick={() => copy(code, "Match code copied")}>
                  <Copy size={16} /> Copy code
                </button>
              </div>
            )}
            {url && (
              <>
                {!host && <MobileButton asChild><a href={url} target="_blank" rel="noopener noreferrer">Join in FC Mobile</a></MobileButton>}
                <button type="button" className="flex min-h-11 items-center gap-1 font-semibold" onClick={() => copy(url, "Invite link copied")}>
                  <Copy size={16} /> Copy link
                </button>
              </>
            )}
          </div>
          {!host && code && !url && (
            <p>Copy the code, then go to Play → Division Rivals → Quick Match and enter it as the Match ID.</p>
          )}
          {!host && url && (
            <p className="text-xs">If the invite doesn’t open the game, {code
              ? "copy the code and enter it in Quick Match."
              : "ask the host for the Match ID in chat."}</p>
          )}
          <p role="status">
            {ready ? "Both players confirmed. Choose your teams in FC Mobile."
              : mine ? "Waiting for your opponent to confirm. Stay in the FC Mobile lobby."
              : opponent ? "Your opponent confirmed. Check that you’re both in the same lobby."
              : "Confirm only when you see both players in the same Head to Head lobby."}
          </p>
          {!mine && (
            <MobileButton type="button" disabled={pending} aria-busy={pending} onClick={() => send({ action: "confirm", revision })}>
              We’re both in the lobby
            </MobileButton>
          )}
        </>
      )}
      {host && (!shared || replace) && (
        <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          if (valid && !pending) send({ action: "share", revision, code: draft.trim() || undefined, url: link.trim() || undefined });
        }}>
          <p>Go to Play → Division Rivals → Quick Match and create a Head to Head match. Return here to share the EA invite link, Match ID or both.</p>
          {replace && <p>A replacement resets both confirmations.</p>}
          <Label htmlFor="match-code" className="block text-play-ink">FC Mobile match code</Label>
          <Input id="match-code" className={mobileField} autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={draft} onChange={event => setDraft(event.target.value)} disabled={pending}
            aria-invalid={invalid} aria-describedby="code-help" placeholder="Paste the code from FC Mobile" />
          <p id="code-help" role={invalid ? "alert" : undefined} className={invalid ? "text-play-danger" : "text-xs"}>
            {invalid ? "Paste only the FC Mobile match code, not a link or oneVone code." : "Use the in-game code, not your oneVone room or stream code."}
          </p>
          <Label htmlFor="match-url" className="block text-play-ink">EA invite link</Label>
          <Input id="match-url" type="url" className={mobileField} autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={link} onChange={event => setLink(event.target.value)} disabled={pending}
            aria-invalid={badLink} aria-describedby="link-help" placeholder="https://s.fcm.ea.com/…" />
          <p id="link-help" role={badLink ? "alert" : undefined} className={badLink ? "text-play-danger" : "text-xs"}>
            {badLink ? "Paste the full https://s.fcm.ea.com/ invite link." : "Use the original link from FC Mobile."}
          </p>
          <MobileButton type="submit" disabled={!valid || pending} aria-busy={pending}>
            <Send /> {pending ? "Sharing…" : "Share private invite"}
          </MobileButton>
        </form>
      )}
      {host && shared && (
        <button type="button" className="min-h-11 font-semibold text-play-link underline" disabled={pending} onClick={() => setReplace(!replace)}>
          {replace ? "Keep current invite" : "Replace invite"}
        </button>
      )}
      {!host && shared && <p>Invalid invite? Ask the host in chat to replace it or give up hosting.</p>}
      {host && !replace && (
        <MobileButton type="button" tone="secondary" disabled={pending} onClick={() => send({ action: "release", revision })}>
          Give up hosting
        </MobileButton>
      )}
    </div>
  );
}
