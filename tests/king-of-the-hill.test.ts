// King of the Hill: the hill win, checkmate still winning, the draw rules and the bot.
import { describe, expect, it } from "vitest";
import { chooseBotMove } from "../src/bot";
import { createEngine, type GameState } from "../src/engine";
import { hillDistance, hillThreats, kingOfTheHill } from "../src/variant/king-of-the-hill";

const engine = createEngine(kingOfTheHill);
const ids = (state: GameState) => engine.legalMoves(state).map((move) => move.id);
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

describe("the hill", () => {
  it.each(["d4", "e4", "d5", "e5"])("a king reaching %s wins", (square) => {
    // The white king starts diagonally outside each hill square and steps onto it.
    const from = { d4: "c3", e4: "f3", d5: "c6", e5: "f6" }[square]!;
    const state = engine.fromFen(`${placeKing(from)} w - - 0 1`);
    const won = engine.apply(state, `${from}${square}`);
    expect(won.status).toMatchObject({ phase: "won", winner: "white", reason: "hill" });
  });

  it("Black can win on the hill too", () => {
    const state = engine.fromFen("8/8/3k4/8/8/8/8/K7 b - - 0 1");
    expect(engine.apply(state, "d6d5").status).toMatchObject({ phase: "won", winner: "black", reason: "hill" });
  });

  it("capturing onto the hill with the king wins", () => {
    const state = engine.fromFen("7k/8/8/8/3p4/4K3/8/8 w - - 0 1");
    expect(engine.apply(state, "e3d4").status).toMatchObject({ phase: "won", winner: "white", reason: "hill" });
  });

  it("the king cannot step onto an attacked hill square", () => {
    // A black rook on the 4th rank covers d4 and e4.
    const state = engine.fromFen("7k/8/8/8/r7/4K3/8/8 w - - 0 1");
    expect(ids(state)).not.toContain("e3e4");
    expect(ids(state)).not.toContain("e3d4");
  });

  it("other pieces on the hill do not win", () => {
    const state = engine.fromFen("7k/8/8/8/8/8/8/K2Q4 w - - 0 1");
    expect(engine.apply(state, "d1d4").status.phase).toBe("playing");
  });

  it("checkmate still wins", () => {
    const state = engine.fromFen("6k1/5ppp/8/8/8/8/8/K2R4 w - - 0 1");
    expect(engine.apply(state, "d1d8").status).toMatchObject({ phase: "won", winner: "white", reason: "checkmate" });
  });
});

describe("draws", () => {
  it("king against king is NOT a draw: either king can still climb the hill", () => {
    expect(engine.fromFen("7k/8/8/8/8/8/8/K7 w - - 0 1").status.phase).toBe("playing");
    expect(engine.fromFen("7k/8/8/8/8/8/8/KN6 w - - 0 1").status.phase).toBe("playing");
  });

  it("stalemate is a draw", () => {
    expect(engine.fromFen("k7/2Q5/1K6/8/8/8/8/8 b - - 0 1").status).toMatchObject({ phase: "draw", reason: "stalemate" });
  });

  it("threefold repetition is still a draw with bare kings", () => {
    let state = engine.fromFen("k7/8/8/8/8/8/8/7K w - - 0 1");
    for (const id of ["h1g1", "a8b8", "g1h1", "b8a8", "h1g1", "a8b8", "g1h1", "b8a8"]) state = engine.apply(state, id);
    expect(state.status).toMatchObject({ phase: "draw", reason: "threefold-repetition" });
  });

  it("the fifty-move rule is still a draw with bare kings", () => {
    expect(engine.apply(engine.fromFen("k7/8/8/8/8/8/8/7K w - - 99 80"), "h1g1").status).toMatchObject({ phase: "draw", reason: "fifty-move" });
  });
});

describe("hill threats (bot and warnings)", () => {
  it("counts only adjacent, safe hill squares", () => {
    expect(hillThreats(engine.fromFen("7k/8/8/8/8/4K3/8/8 w - - 0 1"), "white", engine.std)).toHaveLength(2);
    expect(hillThreats(engine.fromFen("7k/8/8/8/r7/4K3/8/8 w - - 0 1"), "white", engine.std)).toHaveLength(0);
    expect(hillThreats(engine.fromFen("7k/8/8/8/8/8/4K3/8 w - - 0 1"), "white", engine.std)).toHaveLength(0);
  });

  it("measures king distance to the hill", () => {
    expect(hillDistance(engine.fromFen("7k/8/8/8/8/8/8/K7 w - - 0 1").board, "white")).toBe(3);
    expect(hillDistance(engine.fromFen("7k/8/8/8/8/8/8/K7 w - - 0 1").board, "black")).toBe(3);
  });
});

describe("bot", () => {
  it("takes the hill when it can", () => {
    const state = engine.fromFen("r3k3/8/8/8/8/4K3/8/7R w - - 0 1");
    expect(["e3d4", "e3e4"]).toContain(chooseBotMove(engine, state, "hard", { random: seeded(3), timeLimitMs: 300 }));
  });

  it("stops a king that threatens the hill", () => {
    // White's king on e3 threatens d4/e4; Black (to move) has a rook that can cover the 4th rank.
    const state = engine.fromFen("k7/8/8/8/8/4K3/8/7r b - - 0 1");
    const id = chooseBotMove(engine, state, "hard", { random: seeded(4), timeLimitMs: 600 })!;
    const after = engine.apply(state, id);
    const wins = engine.legalMoves(after).filter((move) => engine.apply(after, move.id).status.phase === "won");
    expect(wins).toHaveLength(0);
  });

  it("Hard beats Easy, and bot-vs-bot games stay legal and plain JSON", () => {
    let hardWins = 0;
    for (const seed of [1, 2]) {
      const random = seeded(seed);
      const hard = seed % 2 ? "white" : "black";
      let state: GameState = engine.createInitialState();
      while (state.status.phase === "playing" && state.ply < 200) {
        const id = chooseBotMove(engine, state, state.currentPlayer === hard ? "hard" : "easy", { random, timeLimitMs: state.currentPlayer === hard ? 120 : 20 });
        expect(ids(state)).toContain(id);
        state = engine.apply(state, id!);
      }
      expect(JSON.parse(JSON.stringify(state))).toEqual(state);
      if (state.status.phase === "won" && state.status.winner === hard) hardWins += 1;
    }
    expect(hardWins).toBe(2);
  }, 120000);
});

function placeKing(square: string): string {
  // Builds ranks 8..1 with a black king on h8 and a white king on `square`.
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  const rows: string[] = [];
  for (let r = 8; r >= 1; r -= 1) {
    let row = "";
    let empty = 0;
    for (let f = 0; f < 8; f += 1) {
      const piece = r === 8 && f === 7 ? "k" : r === rank && f === file ? "K" : "";
      if (piece) {
        if (empty) row += empty;
        empty = 0;
        row += piece;
      } else empty += 1;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return rows.join("/");
}
