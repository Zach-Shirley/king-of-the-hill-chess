// Big Hill mode: the 16 squares c3-f6 win, classic mode is unchanged, and the mode is saved in extra.
import { describe, expect, it } from "vitest";
import { createEngine } from "../src/engine";
import { hillDistance, hillMode, hillOf, kingOfTheHill } from "../src/variant/king-of-the-hill";

const engine = createEngine(kingOfTheHill);
const big = (fen: string) => {
  const state = engine.fromFen(fen);
  return { ...state, extra: { hill: "big" as const } };
};

describe("Big Hill", () => {
  it("a king reaching c3 wins in Big mode but not Classic", () => {
    const fen = "7k/8/8/8/8/8/1K6/8 w - - 0 1";
    expect(engine.apply(big(fen), "b2c3").status).toMatchObject({ phase: "won", winner: "white", reason: "hill" });
    expect(engine.apply(engine.fromFen(fen), "b2c3").status.phase).toBe("playing");
  });

  it("a king reaching f6 wins in Big mode but not Classic", () => {
    const fen = "8/8/8/8/8/8/8/K6k b - - 0 1".replace("K6k", "K7");
    const state = engine.fromFen("8/6k1/8/8/8/8/8/K7 b - - 0 1");
    expect(engine.apply({ ...state, extra: { hill: "big" } }, "g7f6").status).toMatchObject({ phase: "won", winner: "black", reason: "hill" });
    expect(engine.apply(state, "g7f6").status.phase).toBe("playing");
    expect(fen).toBeTruthy();
  });

  it("the mode lives in extra and survives a JSON round trip", () => {
    const state = JSON.parse(JSON.stringify(big("7k/8/8/8/8/8/1K6/8 w - - 0 1")));
    expect(hillMode(state)).toBe("big");
    expect(hillOf(state)).toHaveLength(16);
    expect(engine.apply(state, "b2c3").status).toMatchObject({ reason: "hill" });
  });

  it("fresh positions default to Classic and distance uses the hill", () => {
    const state = engine.fromFen("7k/8/8/8/8/8/8/K7 w - - 0 1");
    expect(hillMode(state)).toBe("classic");
    expect(hillDistance(state.board, "white", hillOf(state))).toBe(3);
    expect(hillDistance(state.board, "white", hillOf({ extra: { hill: "big" } }))).toBe(2);
  });
});
