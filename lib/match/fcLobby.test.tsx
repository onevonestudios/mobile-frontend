import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MatchCodeStep } from "@/components/match/MatchCodeStep";
import { confirmLobby, fcLobby, shareCode, validMatchCode } from "./fcLobby";

const room = {
  id: "room1", roomCode: "OV123", verificationCode: "TV123",
  match: { id: "match1", player1Id: "a", player2Id: "b" },
};
const message = (senderId: string, text: string) => ({
  id: senderId + text, senderId, text, matchId: room.match.id, matchRoomId: room.id, isAdmin: false,
});
const invite = message("b", shareCode(" 00Ab-3 "));
const first = message("a", confirmLobby("00Ab-3"));
const second = message("b", confirmLobby("00Ab-3"));

function step(messages: typeof invite[], userId = "a", pending = false) {
  return renderToStaticMarkup(
    <MatchCodeStep lobby={fcLobby(room, userId, messages)} userId={userId} roomCode={room.roomCode}
      pending={pending} send={() => {}} copy={() => {}} />,
  );
}

describe("FC Mobile match codes", () => {
  it("distinguishes the in-game code from the room and streaming codes", () => {
    for (const invalid of [" ", "ov123", "TV123", "hello world", "a\nb", "---", "x".repeat(65)]) {
      expect(validMatchCode(invalid, room.roomCode, room.verificationCode)).toBe(false);
    }
    expect(invite.text).toBe("FC Mobile match code: 00Ab-3");
    expect(validMatchCode(" 00Ab-3 ", room.roomCode)).toBe(true);
  });

  it("lets either player host and shows the opponent a copyable code", () => {
    for (const id of ["a", "b"]) expect(step([], id)).toContain("Share code in chat");
    expect(step([invite], "b")).toContain("You shared");
    expect(step([invite])).toContain("Enter this code in FC Mobile");
    expect(step([invite])).toContain("00Ab-3");
    expect(step([invite])).toContain("Copy");
    expect(step([invite], "a", true)).toContain('aria-busy="true"');
  });

  it("requires both players in this room, not repeated or unrelated confirmations", () => {
    const unrelated = [first, invite, first, first, message("other", second.text),
      message("b", confirmLobby("old")), { ...second, matchRoomId: "old" },
      { ...second, matchId: "other" }, { ...second, isAdmin: true }];
    expect(fcLobby(room, "a", unrelated).ready).toBe(false);
    expect(step(unrelated)).toContain("Waiting for your opponent");
    expect(fcLobby(room, "b", [...unrelated, second]).ready).toBe(true);
  });

  it("reconstructs readiness from chat and resets it when a new code is shared", () => {
    const history = [invite, second, first, message("b", "ready?")];
    expect(step(history)).toContain("Both players confirmed");
    const next = fcLobby(room, "a", [...history, message("a", shareCode("9911")), second]);
    expect(next.invite?.code).toBe("9911");
    expect(next.mine || next.opponent || next.ready).toBe(false);
  });
});
