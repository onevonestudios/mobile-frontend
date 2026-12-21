"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { GametagDialog } from "./GametagDialog";
import { OAuthReturnToast } from "@/components/play/OAuthReturnToast";
import { MatchdayStream } from "./MatchdayStream";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { fcMobileApi, matchRoomApi } from "@/lib/api/endpoints";
import type { MatchRoom, MatchRoomSide, MobileLobbyAction, StreamGate } from "@/lib/api/types";
import { fcLobby } from "@/lib/match/fcLobby";
import { FC_MOBILE_STORES, fcMobileStore } from "@/lib/match/fcMobileStore";
import { KIT_COLOR_PRESETS } from "@/lib/match/kit-color-presets";
import { kitLabel, parseInvite, readyDefaults, rememberedKit } from "@/lib/match/quickPrematch";
import { fcMobilePlayerName } from "@/lib/play/playSteps";
import { STATUS_KEY } from "@/lib/play/queryKeys";

type Props = { room: MatchRoom; gate: StreamGate | null; gateFailed?: boolean; userId: string };
type LobbyProps = Props & {
  lobby: ReturnType<typeof fcLobby>;
  pending: boolean;
  send: (command: MobileLobbyAction) => void;
};

const link = "inline-flex min-h-11 items-center gap-1 font-semibold text-play-link underline";
const subscribe = () => () => {};

function GameStore() {
  const store = useSyncExternalStore(subscribe,
    () => fcMobileStore(navigator.userAgent, navigator.maxTouchPoints), () => FC_MOBILE_STORES.fallback);
  return (
    <a className={link} href={store} target="_blank" rel="noopener noreferrer">
      FC Mobile on {store === FC_MOBILE_STORES.android ? "Google Play" : store === FC_MOBILE_STORES.ios ? "the App Store" : "EA’s download page"}
      <ExternalLink size={16} aria-hidden />
    </a>
  );
}

export async function copyMatchId(value: string, write = (text: string) => navigator.clipboard.writeText(text)) {
  try {
    await write(value);
    toast.success("Copied");
    return true;
  } catch {
    toast.error("Select the text and copy it manually.");
    return false;
  }
}

function Ready({ room, lobby, userId, pending, send }: LobbyProps) {
  const p1 = room.match.player1Id === userId;
  const theirSide = lobby.opponent ? (p1 ? room.player2Side : room.player1Side) : null;
  const theirKit = lobby.opponent ? (p1 ? room.player2KitColor : room.player1KitColor) : null;
  const mySide = lobby.mine ? (p1 ? room.player1Side : room.player2Side) : null;
  const myKit = lobby.mine ? (p1 ? room.player1KitColor : room.player2KitColor) : null;
  const saved = useSyncExternalStore(subscribe, () => rememberedKit(userId), () => null);
  const defaults = readyDefaults(lobby.host, theirSide, theirKit, saved);
  const [sideDraft, setSide] = useState<MatchRoomSide>();
  const [kitDraft, setKit] = useState<string>();
  const side = sideDraft ?? mySide ?? defaults.side;
  const kitColor = kitDraft ?? myKit?.toUpperCase() ?? defaults.kitColor;
  const conflict = side === theirSide;
  const unchanged = lobby.mine && side === mySide && kitColor === myKit?.toUpperCase();
  return (
    <fieldset disabled={pending} className="min-w-0 space-y-3">
      <legend className="font-bold">{lobby.mine ? "You’re ready · adjust if needed" : "Match your side and kit"}</legend>
      <p>Confirm only after you see each other in Head to Head. With one verified stream, oneVone kicks off automatically on the second confirmation.</p>
      {theirSide && <p className="text-play-muted">Opponent: {theirSide === "HOME" ? "Home" : "Away"} · {kitLabel(theirKit) ?? theirKit}</p>}
      <div className="grid grid-cols-2 gap-2">
        {(["HOME", "AWAY"] as const).map(option => (
          <button type="button" key={option} aria-pressed={side === option} disabled={theirSide === option}
            className="min-h-11 rounded-full bg-play-field font-semibold aria-pressed:bg-play-ink aria-pressed:text-white disabled:opacity-60"
            onClick={() => setSide(option)}>{option === "HOME" ? "Home (left)" : "Away (right)"}</button>
        ))}
      </div>
      <p>Kit · {kitLabel(kitColor) ?? kitColor}</p>
      <div className="grid grid-cols-4 gap-2">
        {KIT_COLOR_PRESETS.map(({ hex, label }) => (
          <button key={hex} type="button" aria-label={label} aria-pressed={kitColor === hex}
            style={{ backgroundColor: hex }}
            className="h-11 rounded-xl border aria-pressed:ring-2 aria-pressed:ring-play-ink aria-pressed:ring-offset-2"
            onClick={() => setKit(hex)} />
        ))}
      </div>
      {conflict && <p role="alert">Your opponent took this side. Check your side in FC Mobile.</p>}
      {!unchanged && <MobileButton type="button" tone={lobby.host || lobby.mine ? "primary" : "secondary"} aria-busy={pending} disabled={pending || conflict}
        onClick={() => send({ action: "ready", revision: lobby.revision, side, kitColor })}>
        {lobby.mine ? "Update side and kit" : "Ready to play"}
      </MobileButton>}
    </fieldset>
  );
}

function QuickLobby(props: LobbyProps) {
  const { room, gate, lobby, pending, send } = props;
  const { claimed, host, code, url, revision, takeoverInSeconds: seconds } = lobby;
  const [draft, setDraft] = useState("");
  const [replace, setReplace] = useState(false);
  const shared = !!(code || url);
  const invite = parseInvite(draft, room.roomCode, gate?.verificationCode ?? room.verificationCode);
  const invalid = !!draft.trim() && !invite;
  return (
    <div className="space-y-3">
      {!claimed ? (
        <>
          <p>Host a Head to Head match or wait here to join. You’ll have 60 seconds to share before your opponent can take over.</p>
          <MobileButton type="button" disabled={pending} aria-busy={pending} onClick={() => send({ action: "claim", revision })}>I’ll host</MobileButton>
        </>
      ) : !shared && (
        <div role="status" className="tabular-nums">
          {!host && <p>Waiting for the host’s invite…</p>}
          {seconds !== null && (host
            ? <p>{seconds > 0 ? `Share within ${seconds}s before your opponent can take over.` : "Your opponent can take over until you share."}</p>
            : seconds > 0 ? <p>You can take over in {seconds}s.</p>
              : <MobileButton type="button" disabled={pending} aria-busy={pending} onClick={() => send({ action: "takeover", revision })}>Take over hosting</MobileButton>)}
        </div>
      )}
      {host && (!shared || replace) && (
        <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          if (invite && !pending) send({ action: "share", revision, ...invite });
        }}>
          <p>In FC Mobile, go to Play → Division Rivals → Quick Match. Create Head to Head, not VS Attack.</p>
          {replace && <p>Replacing the invite resets both players’ readiness, sides and kits.</p>}
          <Label htmlFor="private-invite" className="block">Private EA invite link or Match ID</Label>
          <Input id="private-invite" className={mobileField} autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={draft} onChange={event => setDraft(event.target.value)} disabled={pending}
            aria-invalid={invalid} aria-describedby="invite-preview" />
          <p id="invite-preview" role={invalid ? "alert" : "status"} className={invalid ? "text-play-danger" : "text-play-muted"}>
            {invalid ? "Use the original https://s.fcm.ea.com/ link or Match ID, not a room or stream code."
              : invite ? invite.url ? `EA link: ${invite.url}` : `Match ID: ${invite.code}` : "Only your opponent will receive this invite."}
          </p>
          <MobileButton type="submit" disabled={pending || !invite} aria-busy={pending}>Share private invite</MobileButton>
        </form>
      )}
      {claimed && shared && !replace && (
        <>
          {!host && !lobby.mine && (
            <div className="space-y-2 rounded-2xl bg-play-lilac p-3">
              {url && <MobileButton asChild><a href={url} target="_blank" rel="noopener noreferrer">Join in FC Mobile</a></MobileButton>}
              {!url && code && <>
                <p>Enter this Match ID in Play → Division Rivals → Quick Match.</p>
                <strong className="block select-all font-mono text-lg">{code}</strong>
                <MobileButton type="button" onClick={() => copyMatchId(code)}>Copy Match ID</MobileButton>
              </>}
              <p className="text-xs">Can’t join? Ask the host in chat to replace the invite with a Match ID.</p>
            </div>
          )}
          <Ready {...props} />
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
        <GameStore />
        {host && shared && <button type="button" className={link} disabled={pending} onClick={() => setReplace(!replace)}>
          {replace ? "Keep current invite" : "Replace invite"}
        </button>}
        {host && !replace && <button type="button" className={link} disabled={pending} onClick={() => send({ action: "release", revision })}>Give up hosting</button>}
      </div>
    </div>
  );
}

export function QuickPrematch(props: Props) {
  const { room, gate, userId } = props;
  const client = useQueryClient();
  const code = room.roomCode;
  const p1 = room.match.player1Id === userId;
  const me = p1 ? room.match.player1 : room.match.player2;
  const opponent = fcMobilePlayerName(p1 ? room.match.player2 : room.match.player1);
  const [edit, setEdit] = useState(false);
  const status = useQuery({ queryKey: STATUS_KEY, queryFn: fcMobileApi.status });
  const snapshot = useQuery({
    queryKey: ["mobile-lobby", code, userId],
    queryFn: () => matchRoomApi.mobileLobby(code),
    refetchInterval: 2500, refetchOnWindowFocus: "always", retry: false, gcTime: 0,
  });
  const lobby = snapshot.isSuccess ? fcLobby(snapshot.data, userId, p1, code, gate?.verificationCode ?? room.verificationCode) : null;
  const refresh = () => {
    for (const queryKey of [["room", code], ["gate", code], ["mobile-lobby", code, userId]]) {
      void client.invalidateQueries({ queryKey });
    }
  };
  const send = useMutation({
    mutationFn: (command: MobileLobbyAction) => matchRoomApi.updateMobileLobby(code, command),
    onSuccess: async (state, command) => {
      if (command.action === "ready") rememberedKit(userId, command.kitColor);
      const queryKey = ["mobile-lobby", code, userId];
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, state);
    },
    onError: error => toast.error(error.message),
    onSettled: refresh,
  });
  if (!props.gateFailed && gate?.streamSetupExpired) {
    return <p role="status" className="rounded-play bg-white p-5">Stream setup time expired. Waiting for the room to close.</p>;
  }
  return (
    <section className="space-y-3 rounded-play bg-white p-5 text-sm text-play-ink [overflow-wrap:anywhere]">
      <Suspense fallback={null}><OAuthReturnToast /></Suspense>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">IGN · {status.data?.profile?.inGameName || fcMobilePlayerName(me)}</h2>
        {status.isError ? <button className={link} type="button" onClick={() => status.refetch()}>Retry IGN</button>
          : <button className={`${link} shrink-0`} type="button" disabled={!status.data} onClick={() => setEdit(true)}>Edit IGN</button>}
      </div>
      <p role="status" className="rounded-2xl bg-play-mint p-3 font-semibold">
        {opponent} · {!lobby ? "Checking…" : lobby.opponent ? "Ready to play"
          : lobby.code || lobby.url ? "Not ready yet" : lobby.claimed && !lobby.host ? "Creating invite" : "Waiting for invite"}
      </p>
      <p className="text-xs text-play-muted">Keep this room, private invites and the FC Mobile lobby off stream.</p>
      {snapshot.isPending ? <p role="status">Checking lobby…</p> : !lobby ? (
        <p role="alert">Couldn’t load the lobby. <button type="button" className={link} onClick={refresh}>Retry</button></p>
      ) : <QuickLobby key={`${code}:${userId}:${lobby.revision}`} {...props} lobby={lobby} pending={send.isPending} send={send.mutate} />}
      <MatchdayStream room={room} userId={userId} gate={gate} failed={!!props.gateFailed} />
      <GametagDialog editOnly open={edit} onOpenChange={setEdit} status={status.data} onConfirmed={refresh} />
    </section>
  );
}
