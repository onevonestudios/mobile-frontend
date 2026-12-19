import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { InPlayStreams, ScoreReportStatus, ScoreSubmit } from "@/components/match/ScoreSubmit";
import type { MatchRoom, StreamGate } from "@/lib/api/types";
import { toPlayerOrder } from "./playSteps";

describe("independent score submission", () => {
  it("distinguishes a sealed report from the human review hold", () => {
    expect(renderToStaticMarkup(<ScoreReportStatus sealed />)).toContain("Your score is sealed");
    const pending = renderToStaticMarkup(<ScoreReportStatus sealed={false} />);
    expect(pending).toContain("A reviewer");
    expect(pending).toContain("Points are pending");
  });

  it("starts both players at zero and explains the single private submission", () => {
    const room = { match: { player1Id: "one" }, livePlayer1Score: 7, livePlayer2Score: 4 } as MatchRoom;
    const html = renderToStaticMarkup(
      <ScoreSubmit room={room} userId="two" opponentName="Rival" pending onSubmit={() => {}} />,
    );
    expect(html.match(/>0<\/span>/g)).toHaveLength(2);
    expect(html).toContain("Reports stay private");
    expect(html).toContain("only submit once");
    expect(html).toContain('aria-busy="true"');
    expect(toPlayerOrder("two", room, 3, 1)).toEqual([1, 3]);
  });

  it("offers the dropped player's platform only and distinguishes probe errors", () => {
    const gate = {
      player1: { platform: "TWITCH", activated: true, isLive: true },
      player2: { platform: "YOUTUBE", activated: true, isLive: false },
    } as StreamGate;
    const render = (isP1: boolean, failed = false) => renderToStaticMarkup(
      <InPlayStreams gate={gate} isP1={isP1} failed={failed} pending={false} retry={() => {}} />,
    );
    expect(render(false)).toContain("Retry YouTube activation");
    expect(render(false)).not.toContain("Retry Twitch");
    expect(render(true)).toContain("Your stream: live");
    expect(render(true)).not.toContain("Retry");
    expect(render(false, true)).toContain("Stream status unavailable");
    expect(render(false, true)).not.toContain("not live");
  });
});
