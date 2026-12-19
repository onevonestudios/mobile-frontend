import { useState } from "react";
import { Copy, Send } from "lucide-react";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmLobby, type fcLobby, shareCode, validMatchCode } from "@/lib/match/fcLobby";

type Props = {
  lobby: ReturnType<typeof fcLobby>;
  userId: string;
  roomCode: string;
  verification?: string | null;
  pending: boolean;
  send: (message: string) => void;
  copy: (code: string) => void;
};

export function MatchCodeStep({ lobby, userId, roomCode, verification, pending, send, copy }: Props) {
  const { invite, mine, opponent, ready } = lobby;
  const [draft, setDraft] = useState("");
  const [replace, setReplace] = useState(false);
  const valid = validMatchCode(draft, roomCode, verification);
  const invalid = !!draft.trim() && !valid;
  return (
    <div className="space-y-3 px-4 pb-5 text-sm text-play-muted">
      {invite && (
        <>
          <div className="space-y-2 rounded-2xl bg-play-blue p-4 text-play-ink">
            <p>{invite.senderId === userId ? "You shared this match code" : "Your opponent shared this match code"}</p>
            <div className="flex items-center justify-between gap-2">
              <strong className="break-all font-mono text-2xl">{invite.code}</strong>
              <button type="button" className="flex min-h-11 shrink-0 items-center gap-1 font-semibold" onClick={() => copy(invite.code)}>
                <Copy size={16} /> Copy
              </button>
            </div>
          </div>
          <p role="status">
            {ready ? "Both players confirmed. Choose your teams in FC Mobile."
              : mine ? "Waiting for your opponent to confirm. Stay in the FC Mobile lobby."
              : opponent ? "Your opponent confirmed. Check that you’re both in the same lobby."
              : invite.senderId === userId ? "Wait for your opponent to enter this code. Confirm when you see them in FC Mobile."
              : "Enter this code in FC Mobile. Confirm when you see both players in the same lobby."}
          </p>
          {!mine && !replace && (
            <MobileButton type="button" disabled={pending} aria-busy={pending} onClick={() => send(confirmLobby(invite.code))}>
              We’re both in the lobby
            </MobileButton>
          )}
          <button type="button" className="min-h-11 font-semibold text-play-link underline" disabled={pending} onClick={() => setReplace(!replace)}>
            {replace ? "Keep current code" : "Share a replacement code"}
          </button>
        </>
      )}
      {(!invite || replace) && (
        <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          if (valid && !pending) send(shareCode(draft));
        }}>
          <p>Either player can create a Head to Head match in FC Mobile. Agree who will host in chat. VS Attack does not count.</p>
          <p>{replace ? "A new code resets both confirmations." : "Joining instead? Wait here for the host’s code, then enter it in FC Mobile."}</p>
          <Label htmlFor="match-code" className="block text-play-ink">Host’s FC Mobile match code</Label>
          <Input id="match-code" className={mobileField} autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={draft} onChange={event => setDraft(event.target.value)} disabled={pending}
            aria-invalid={invalid} aria-describedby="code-help" placeholder="Paste the code from FC Mobile" />
          <p id="code-help" className={invalid ? "text-play-danger" : "text-xs"}>
            {invalid ? "Check the code. Use only the letters, numbers or hyphens from FC Mobile." : "Use the in-game code, not your oneVone room or stream code."}
          </p>
          <MobileButton type="submit" disabled={!valid || pending} aria-busy={pending}>
            <Send /> {pending ? "Sending…" : "Share code in chat"}
          </MobileButton>
        </form>
      )}
    </div>
  );
}
