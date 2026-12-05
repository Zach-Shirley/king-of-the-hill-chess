// King of the Hill: normal chess, plus a second way to win. A king that reaches one of the four
// centre squares (d4, e4, d5, e5) wins on the spot. Kings can never move into check, so the hill
// is only reachable when it is safe. Checkmate still wins. Insufficient material is NOT a draw
// (a bare king can still climb the hill); stalemate, threefold repetition and the fifty-move rule are.
import { defineVariant, findKind, opponentOf, playerName, type Board, type GameState, type Player, type Square, type StdRules } from "../engine";

export const HILL: Square[] = [
  { row: 3, col: 3 },
  { row: 3, col: 4 },
  { row: 4, col: 3 },
  { row: 4, col: 4 }
];
// Big Hill: the sixteen squares c3 to f6 (rows 2-5, columns 2-5). A king on any of them wins.
export const BIG_HILL: Square[] = [2, 3, 4, 5].flatMap((row) => [2, 3, 4, 5].map((col) => ({ row, col })));

export type HillMode = "classic" | "big";
export type HillExtra = { hill: HillMode };

// The hill mode for new games, chosen on the home screen (kept per device). Workers have no
// storage: classic.
const MODE_KEY = "king-of-the-hill:hill";
export function preferredHill(): HillMode {
  try {
    return localStorage.getItem(MODE_KEY) === "big" ? "big" : "classic";
  } catch {
    return "classic";
  }
}
export function setPreferredHill(mode: HillMode) {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Private mode: the choice lasts for this page load.
  }
}

// The hill a game is played on (saved games and bare FENs without a mode are classic).
export const hillMode = (state: { extra: unknown }): HillMode => ((state.extra as Partial<HillExtra> | null)?.hill === "big" ? "big" : "classic");
export const hillOf = (state: { extra: unknown }): Square[] => (hillMode(state) === "big" ? BIG_HILL : HILL);
export const onHill = (square: Square | null, hillSquares: Square[] = HILL) =>
  Boolean(square && hillSquares.some((hill) => hill.row === square.row && hill.col === square.col));

// King steps to the nearest hill square (0 on the hill).
export function hillDistance(board: Board, player: Player, hillSquares: Square[] = HILL): number {
  const king = findKind(board, player, "king");
  if (!king) return 8;
  return Math.min(...hillSquares.map((hill) => Math.max(Math.abs(hill.row - king.row), Math.abs(hill.col - king.col))));
}

// Hill squares `player`'s king could step onto right now if it were their move: adjacent, not
// holding a friendly piece, and not attacked (the move would otherwise be illegal).
export function hillThreats(state: GameState, player: Player, std: StdRules): Square[] {
  const king = findKind(state.board, player, "king");
  if (!king) return [];
  const enemy = opponentOf(player);
  return hillOf(state).filter((hill) => {
    if (Math.max(Math.abs(hill.row - king.row), Math.abs(hill.col - king.col)) !== 1) return false;
    const occupant = state.board[hill.row][hill.col];
    if (occupant && occupant.player === player) return false;
    // Test the square with the king lifted off its current one, so it can't shield itself.
    const board = state.board.map((row) => row.slice());
    board[king.row][king.col] = null;
    return !std.isSquareAttacked({ ...state, board }, hill, enemy);
  });
}

const DISTANCE_BONUS = [0, 90, 35, 12, 0, 0, 0, 0, 0];

export const kingOfTheHill = defineVariant<HillExtra>({
  id: "king-of-the-hill-chess",
  name: "King of the Hill",
  tagline: "Foundry Chess",
  summary: "Chess with a second way to win: march your king onto one of the four centre squares.",
  rules: [
    { title: "The hill", text: "The four centre squares, d4, e4, d5 and e5, are the hill. Move your king onto any of them and you win immediately. In Big Hill mode (chosen on the home screen) the hill is the sixteen squares from c3 to f6." },
    { title: "Safe climbing", text: "Your king still can't move into check, so you can only take the hill when the square isn't attacked. Your opponent defends by covering the centre." },
    { title: "Checkmate", text: "Checkmate still wins too. Check, castling, en passant and promotion are all normal." },
    { title: "Draws", text: "Stalemate, threefold repetition and the fifty-move rule are draws. Insufficient material is not: a lone king can still climb the hill." }
  ],
  credit: "King of the Hill is a traditional chess variant, popularised online by Lichess and the Chess Variants community. This app is an independent implementation.",

  initExtra: () => ({ hill: "classic" }),
  setup: (state) => ({ ...state, extra: { ...state.extra, hill: preferredHill() } }),

  outcome(state, context, std) {
    // Only the side that just moved can have arrived on the hill.
    const mover = opponentOf(state.currentPlayer);
    if (onHill(findKind(state.board, mover, "king"), hillOf(state))) {
      return { winner: mover, reason: "hill", message: `${playerName(mover)}'s king took the hill` };
    }
    const result = std.outcome(state, context);
    if (result?.reason !== "insufficient-material") return result;
    // Skip the insufficient-material draw but keep the draws std.outcome checks after it.
    if ((state.positionCounts[std.positionKey(state)] ?? 0) >= 3) {
      return { winner: null, reason: "threefold-repetition", message: "Draw by threefold repetition" };
    }
    if (state.halfmoveClock >= 100) return { winner: null, reason: "fifty-move", message: "Draw by the fifty-move rule" };
    return null;
  },

  evaluate(state, me, std) {
    const you = opponentOf(me);
    const toMove = state.currentPlayer;
    const hill = hillOf(state);
    // The side to move with a safe hill square next to its king simply wins.
    if (hillThreats(state, toMove, std).length) return toMove === me ? 20_000 : -20_000;
    let score = std.evaluate(state, me);
    // A pull toward the centre that grows as the king gets close, bigger once queens are gone
    // (an exposed king is far less dangerous then).
    const queensOn = state.board.some((row) => row.some((piece) => piece?.kind === "queen"));
    const scale = queensOn ? 1 : 2;
    score += (DISTANCE_BONUS[hillDistance(state.board, me, hill)] - DISTANCE_BONUS[hillDistance(state.board, you, hill)]) * scale;
    // The side not to move threatening the hill: must be parried, two threats usually can't be.
    const against = hillThreats(state, opponentOf(toMove), std).length;
    if (against) score += (toMove === me ? -1 : 1) * (against >= 2 && hill === HILL ? 600 : 90);
    return score;
  }
});
