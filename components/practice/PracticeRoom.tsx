"use client";

import { useState } from "react";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validMatchUrl } from "@/lib/match/fcLobby";
import { practiceReport, type Command, type Pilot } from "@/lib/practice/pilot";
import { RecordingUpload } from "./RecordingUpload";

type Props = {
  session: Pilot;
  pending: boolean;
  send: (command: Command) => void;
  refresh: () => void;
};

function InviteForm({ pending, send }: Pick<Props, "pending" | "send">) {
  const [value, setValue] = useState("");
  const invite = value.trim();
  const valid = validMatchUrl(invite) || /^[a-zA-Z0-9_-]{1,128}$/.test(invite);
  return (
    <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      if (valid && !pending) send({ action: "invite", invite });
    }}>
      <p>Create a Quick Match in FC Mobile. Keep recording off while sharing the invitation.</p>
      <Label htmlFor="invite">Original EA link or Match ID</Label>
      <Input id="invite" className={mobileField} value={value} autoComplete="off" autoCapitalize="none"
        spellCheck={false} maxLength={2048} onChange={event => setValue(event.target.value)}
        aria-invalid={!!invite && !valid} aria-describedby="invite-help" />
      <p id="invite-help" className="text-play-muted">Use an s.fcm.ea.com link or a code with letters, numbers, dashes or underscores.</p>
      <MobileButton type="submit" disabled={!valid || pending} aria-busy={pending}>Share private invite</MobileButton>
    </form>
  );
}

function ScoreReport({ pending, send }: Pick<Props, "pending" | "send">) {
  const [yours, setYours] = useState("");
  const [theirs, setTheirs] = useState("");
  const report = practiceReport(yours, theirs);
  const field = (id: string, label: string, value: string, setValue: (value: string) => void) => (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} className={mobileField} inputMode="numeric" autoComplete="off" required
        value={value} disabled={pending} aria-describedby="score-help"
        aria-invalid={!!value && !/^\d{1,2}$/.test(value)} onChange={event => setValue(event.target.value)} />
    </div>
  );
  return (
    <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      if (report && !pending) send(report);
    }}>
      <h2 className="text-lg font-bold tracking-tight">Practice score</h2>
      <p>Report the final score independently. Your opponent won’t see your report, and you can’t change it once sealed.</p>
      <div className="grid grid-cols-2 gap-3">
        {field("goals-for", "Your goals", yours, setYours)}
        {field("goals-against", "Opponent’s goals", theirs, setTheirs)}
      </div>
      <p id="score-help" className="text-play-muted">Enter whole numbers from 0 to 99.</p>
      <MobileButton type="submit" disabled={!report || pending} aria-busy={pending}>Seal practice score</MobileButton>
    </form>
  );
}

function GuestInvite({ invite }: { invite: string }) {
  const [message, setMessage] = useState("");
  if (validMatchUrl(invite)) {
    return <MobileButton asChild><a href={invite} rel="noopener noreferrer">Join in FC Mobile</a></MobileButton>;
  }
  return (
    <>
      <p>Enter this Match ID in FC Mobile:</p>
      <p className="select-all break-all rounded-2xl bg-play-field p-4 text-lg font-bold">{invite}</p>
      <MobileButton tone="secondary" onClick={async () => {
        try {
          await navigator.clipboard.writeText(invite);
          setMessage("Match ID copied.");
        } catch {
          setMessage("Press and hold the Match ID to copy it.");
        }
      }}>Copy Match ID</MobileButton>
      <p role="status">{message}</p>
    </>
  );
}

export function Challenge({ code, close }: { code: string; close: () => void }) {
  return (
    <section className="fixed inset-0 z-50 grid place-content-center gap-5 overflow-auto bg-play-canvas p-5 text-center text-play-ink">
      <h1 className="text-lg font-bold">Practice challenge</h1>
      <p className="break-all text-3xl font-bold tracking-wide">{code}</p>
      <MobileButton autoFocus tone="secondary" onClick={close}>I’ve stopped recording</MobileButton>
    </section>
  );
}

export function PracticeRoom({ session: s, pending, send, refresh, showChallenge }: Props & {
  showChallenge: (code: string) => void;
}) {
  const host = s.recorder === "me";
  const consent = s.consented && s.opponentConsented;
  const action = (command: Command, label: string) => (
    <MobileButton disabled={pending} aria-busy={pending} onClick={() => send(command)}>{label}</MobileButton>
  );

  if (!s.eligible) return <p>Practice is invitation only.</p>;
  if (s.state === "IDLE") return (
    <>
      <p>One volunteer records the game privately after both players agree. You can leave at any time without penalty.</p>
      {action({ action: "join" }, "Find a practice opponent")}
    </>
  );
  if (s.state === "SEARCHING") return <p role="status">Looking for another invited player…</p>;
  if (!s.sessionId) return <p role="alert">Practice session unavailable. Refresh the page.</p>;
  if (s.state === "ENDED" || s.state === "SUBMITTED") {
    const submitted = s.state === "SUBMITTED";
    return (
      <>
        {submitted ? <p role="status">Recording submitted for private review.</p>
          : host && <p>Stop recording before entering scores or opening your photos.</p>}
        {s.reported ? <p role="status">Your practice score is sealed.</p>
          : <ScoreReport pending={pending} send={send} />}
        {!submitted && consent && s.recorder === "opponent" && (
          <p>Use Back to Play while the host uploads. Leaving the session cancels the upload for both players.</p>
        )}
        {!submitted && consent && host && !s.reported && <p>Seal your score to upload the recording.</p>}
        {!submitted && consent && host && s.reported && (
          <>
            <p>Upload within 24 hours of ending practice. Preview the video locally before uploading.</p>
            {!!s.uploadedBytes && <p role="status">{(s.uploadedBytes / 1048576).toFixed(1)} MiB received.</p>}
            <RecordingUpload id={s.sessionId} refresh={refresh} />
          </>
        )}
      </>
    );
  }
  if (s.state === "PLAYING") {
    if (!consent || !s.recorder) return <p>Do not record. Both players must agree first.</p>;
    return (
      <>
        {host ? (
          <>
            <p>Turn on Do Not Disturb, hide notifications and turn off your microphone. Open the challenge first, then start your phone’s built-in screen recorder.</p>
            <p>Record the challenge for a few seconds. Switch straight to the game lobby, show both names and capture uninterrupted play through the final score. Stop before returning here or opening personal apps.</p>
            {s.challenge ? <MobileButton onClick={() => s.challenge && showChallenge(s.challenge)}>Show challenge only</MobileButton>
              : <p role="status">Waiting for the recording challenge…</p>}
          </>
        ) : <p>Return to FC Mobile. Wait for the host to record the lobby before kickoff. You don’t need to record.</p>}
        <MobileButton tone="secondary" disabled={pending} aria-busy={pending} onClick={() => send({ action: "end" })}>
          Finish practice after full time
        </MobileButton>
      </>
    );
  }
  if (!s.consented) return (
    <>
      <h2 className="text-lg font-bold">Agree to private recording?</h2>
      <p>A volunteer will record the challenge, both in-game names, lobby, gameplay and final score. Keep microphones off and hide notifications.</p>
      <p>Only authorised reviewers can access uploads. They may use local AI to check the match. Uploaded videos are scheduled for deletion seven days after submission. This won’t delete the copy on the host’s phone.</p>
      <p>Recording is optional. Both players must agree before anyone records.</p>
      {action({ action: "consent" }, "I agree to private recording")}
    </>
  );
  if (!consent) return <p role="status">Waiting for your opponent’s consent. Keep recording off.</p>;
  if (!s.recorder) return (
    <>
      <p>Both players agreed. One volunteer hosts, records with their phone’s built-in recorder and uploads privately after play. If neither volunteers, leave without penalty.</p>
      {action({ action: "volunteer" }, "I’ll host and record")}
    </>
  );
  if (!s.invite) return host ? <InviteForm pending={pending} send={send} /> : <p role="status">Waiting for the host’s invitation…</p>;
  if (s.ready) return <p role="status">You’re ready. Waiting for your opponent. Keep recording off.</p>;
  return (
    <>
      {host ? <p>Invitation shared. Keep recording off until you see the challenge.</p> : <GuestInvite key={s.invite} invite={s.invite} />}
      {s.opponentReady && <p role="status">Your opponent is ready.</p>}
      <p>Confirm only when you see each other in the lobby. Once both confirm, the host records the challenge before kickoff.</p>
      {action({ action: "ready" }, "Ready to play")}
    </>
  );
}
