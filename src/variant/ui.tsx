// Presentation for King of the Hill: the four hill squares glow, a crown marks a king that can
// step onto the hill next move, and the panel shows how far each king is from the centre.
import type { ReactNode } from "react";
import { Mountain } from "lucide-react";
import { createEngine, opponentOf, PLAYERS, playerName, type GameState, type Piece, type Player, type PlayerView, type Square } from "../engine";
import { hillDistance, hillMode, hillOf, hillThreats, kingOfTheHill, onHill } from "./king-of-the-hill";

export type VariantUi = {
  pieceBadge?: (view: PlayerView, piece: Piece, square: Square) => ReactNode;
  squareClassName?: (view: PlayerView, square: Square, piece: Piece | null, state: GameState) => string;
  panel?: (state: GameState, view: PlayerView, viewer: Player | null) => ReactNode;
};

const std = createEngine(kingOfTheHill).std;

export const VARIANT_UI: VariantUi = {
  squareClassName: (_view, square, piece, state) => {
    if (!onHill(square, hillOf(state))) return "";
    return piece?.kind === "king" ? "hill-square hill-taken" : "hill-square";
  },

  panel: (state) => {
    const playing = state.status.phase === "playing";
    const threatBy = playing ? opponentOf(state.currentPlayer) : null;
    const threatened = threatBy ? hillThreats(state, threatBy, std).length > 0 : false;
    return (
      <div className="hill-panel">
        <p className="hill-title">
          <Mountain size="1.05em" strokeWidth={2.2} aria-hidden="true" /> {hillMode(state) === "big" ? "King on any of c3 to f6 wins (Big Hill)" : "King on d4, e4, d5 or e5 wins"}
        </p>
        {PLAYERS.map((player) => {
          const distance = hillDistance(state.board, player, hillOf(state));
          // One step away: say whether a hill square next to the king is actually open.
          const open = distance === 1 && hillThreats(state, player, std).length > 0;
          const text =
            distance === 0 ? "on the hill." : distance === 1 ? (open ? "king is 1 step away, and the hill is open!" : "king is 1 step away, but the hill is covered.") : `king is ${distance} steps away.`;
          return (
            <p key={player} className={`hill-line ${open ? "hill-close" : ""}`}>
              <strong>{playerName(player)}:</strong> {text}
            </p>
          );
        })}
        {threatened && threatBy ? (
          <p className="hill-warning" role="status">
            {playerName(threatBy)}'s king can take the hill next move. {playerName(state.currentPlayer)}, cover it!
          </p>
        ) : null}
      </div>
    );
  }
};
