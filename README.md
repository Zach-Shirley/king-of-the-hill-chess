# King of the Hill Chess

Chess with a second way to win: march your king onto one of the four centre squares (d4, e4, d5, e5). Checkmate still wins too, so every king walk is a gamble.

**Live:** https://king-of-the-hill-chess.vercel.app

**Mirror:** https://zach-shirley.github.io/king-of-the-hill-chess/ (GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main`)

**Status:** Playable v1.0 (2026-12-03): full rules, a bot at three strengths that races for and defends the hill, pass-and-play and offline install.

![White's king one step from the hill, with the warning telling Black to cover it](docs/screenshots/threat.jpg)

## How to play

1. **Normal chess, plus the hill.** The four glowing centre squares are the hill.
2. **Step your king onto any hill square and you win immediately.** Capturing onto it counts.
3. **Your king still can't move into check,** so you can only climb when the square isn't attacked. Defend by keeping the centre covered.
4. **Checkmate also wins.** Stalemate, threefold repetition and the fifty-move rule are draws. Insufficient material isn't, because a lone king can still climb the hill.

The side panel shows how far each king is from the hill. When the player who just moved can take the hill next turn, a warning tells the other side to cover it.

## Big Hill mode

Pick **Hill: Big** on the home screen to play with a bigger hill: any king reaching one of the 16 squares from c3 to f6 wins. Classic (d4, e4, d5, e5) is the default. The choice applies to new games and is saved in the game state, so saved games keep it. The glowing squares, side panel, rules text and the bot's distance-to-hill evaluation all follow the game's hill.

## What it is

- **Full chess rules** (castling, en passant, promotion, check, checkmate) plus the hill win.
- **A bot that understands the hill.** It wins at once if its king has a safe hill square next to it. It feels a pull toward the centre that grows near the hill and doubles once queens are off. It pays a penalty when the other side threatens the hill, and a larger one for a double threat it can't parry.
- **Play modes:** vs bot (Easy, Medium, Hard) as either colour, or pass-and-play. Undo, resign, a move list, material counts.
- **Installable and offline** (web app manifest and service worker). It works at a domain root or under any sub-path (`/play/king-of-the-hill-chess/` in the Foundry Arcade). The game in progress is saved.

## Run it locally

```powershell
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # rules, perft, bot and King of the Hill tests
npm run build      # type-check and build to dist/ (with the offline service worker)
```

Build for a sub-path: `npx vite build --base=/play/king-of-the-hill-chess/`.

## How it works

Copied from the [Foundry chess starter](https://github.com/Zach-Shirley/chess-starter). All the rules live in `src/variant/king-of-the-hill.ts`:

- **`outcome`** adds the hill win before the standard results and drops only the insufficient-material draw.
- **`hillThreats`** finds safe hill squares next to a king. It lifts the king off its square so the king can't shield the target, and it's what the bot and the warning both use.
- **`evaluate`** teaches the bot the race.

`src/variant/ui.tsx` paints the hill, pulses a square when a king stands on it, and shows the status panel.

## Verification

- **Automated (`npm test`, 137 tests):**
  - King of the Hill (`tests/king-of-the-hill.test.ts`, 18 tests):
    - **Wins:** each of the four hill squares wins, for Black too and by capture. The king can't step onto an attacked hill square, other pieces on the hill don't count, and checkmate still wins.
    - **Draws:** bare kings and king plus knight play on. Stalemate, threefold repetition and the fifty-move rule are draws.
    - **Threats and distance:** the threat finder and the distance count give the right answers.
    - **Bot:** it takes the hill, stops a king that threatens it, and Hard beat Easy in both seeded games, which stayed legal and plain JSON.
  - The starter's perft, rules and bot suites still pass.
- **Browser:** a headless Playwright run played 1.e3 h6 2.Ke2 h5 3.Kd3. The warning appeared and the four hill squares were highlighted. After 3...g6 4.Kd4, the dialog read "White wins! White's king took the hill", the hill square glowed, and there were no console errors.
- **AI browser tester (Claude Haiku), live site:**
  - The rules card and credit are present, and the hill warning and win dialog appeared.
  - With a knight and a pawn covering d4, the king on d3 was not offered d4.
  - In a Hard bot game, the bot's king walked e8, d7, d6, d5 and won on the hill.
  - No console errors and no bugs found.
- **Not tested:** real phones (emulated only), sound on real speakers, installing the app on iOS.

- **Polish pass (2026-12-04):**
  - An AI play-tester (Claude Haiku) found that the panel said "1 step away" even when every hill square beside the king was covered. It now says "the hill is open!" or "the hill is covered", and only an open hill is highlighted.
  - The game-over dialog labels its totals as material.
  - Phone check (360x740 and 390x844): no horizontal overflow, and the board, hill squares and status fit on screen.

- **Polish pass 2 (2026-12-04): move list, undo, rules, sound and animation.**
  - Earlier moves in the move list are buttons that go back to that position (against a bot, to the start of your turn).
  - Undo and going back now feed a **Redo** button. Ctrl+Z undoes, Ctrl+Y or Ctrl+Shift+Z redoes, and `?` opens the rules.
  - The rules open automatically the first time a device starts a game.
  - New sounds for a game starting and for undo. A ring bursts from the square of a capture, the newest move pops into the list, and moves within one turn are spaced apart.
  - `src/ui/timeline.ts` holds the undo/redo/go-back logic as pure functions, with 6 tests in `tests/timeline.test.ts`.
  - A headless browser check of the built app passed with no console errors. It covered the first-game rules overlay (shown once only), Ctrl+Z, Ctrl+Y, the Redo button, clicking an earlier move, `?`, and Undo/Redo against the bot.
  - AI play-testers (Claude Haiku, one per game, on local builds of this code) passed every game, with no functional bugs:
    - the rules overlay shows once only;
    - clicking a move jumps back, and Redo returns;
    - Ctrl+Z, Ctrl+Y and the buttons work, and a new move clears Redo;
    - Undo against the Medium bot returns to your turn;
    - all five footer buttons fit on a phone;
    - the capture burst was confirmed only through the page's code: screenshots came too late to see it.
  - Fixes from that run:
    - each move button now has its own label for screen readers ("Go back to after e4");
    - the key handler ignores key events that don't come from an element;
    - Shift+/ also opens the rules.

## Timed games (clock pass)

- **Chess clocks.** Pick a clock on the home screen: Off, 3+2, 5+3 or 10+5 (minutes each, plus seconds added per turn). The choice is remembered on this device and used for new Pass & Play and bot games.
- Each player bar shows its side's time. The clock of the side to move runs from the first move, and finishing a turn adds the increment. It pauses while the rules, a dialog or the promotion picker is open. Under 20 seconds it turns red, and under 10 it shows tenths.
- Running out of time loses the game. Undo, Redo and going back to a move are locked after a timeout. Undo during a game does not refund time.
- A reload or closing the tab mid-game keeps both clocks.
- Verified by a headless check of the built app (picker, increment, reload, flag, Off) and `tests/clock.test.ts`.

## Hints, records and move export

- **Hint** (lightbulb in the game panel, or the H key): the hard bot's pick for your position. The status box names the move, the piece is outlined and selected, and its target square pulses, so one click plays it. The hint disappears as soon as the position changes. When the best step is a button (such as a roll), the hint names the button and never reveals a random result.
- **Record against the bots:** the Play a Bot dialog shows your wins, draws and losses against the chosen level, with a Reset. A finished bot game counts once, and the game-over dialog shows the updated record and how many hints you used.
- **Copy moves** (clipboard button in the game panel, or in the game-over dialog): copies the game as PGN-style text with a header (players, date, time control, result) and numbered moves.
- Verified by a headless check of the built app (hint, copy, record, game-over note), `tests/extras.test.ts` and a Haiku play-test.
- Play-test results: two Haiku testers played all five games with hints, copying, records, clocks, undo and Pass & Play. Fixed after their run: a bot game resigned before any move now counts toward the record; pressing H again on the same position no longer counts another hint; the hint stays shut while a dialog is open. A report of the clock running on the wrong side in Dice Chess did not reproduce (40 headless samples through rolls and bot turns).

## Known limitations

- No online multiplayer. Copied moves use this game's own notation, so standard chess apps may not import them. A timeout always wins for the other side, even when they could not checkmate.
- The bot is a compact JavaScript search: strong for casual play, nowhere near a dedicated engine.

## Story

Zach is building a family of chess variants for the Foundry Arcade, one repo per variant, each copied from a shared chess starter. King of the Hill is a classic online variant and a quick, aggressive alternative to normal chess. Built in one session on 2026-12-03.

## AI assistance and Zach's role

Built by Claude (Anthropic) coding agents in Zach's Foundry workflow. Zach picked the variant list and set the requirements and publication standard. The agent wrote the variant, tests and docs, and an AI browser tester (Claude Haiku) played the live build.

## Attribution

- **King of the Hill** is a traditional chess variant, best known today from Lichess and the Chess Variants community; it has no single credited inventor. This app is an independent implementation of the common rules (lichess-style: no insufficient-material draw).

- Piece, board and home-screen art are original renders from this repo's three.js studio (`art/`).
- Fonts: Inter and Unbounded (SIL Open Font License), bundled via Fontsource.
- Icons: Lucide (ISC License).
- Bot evaluation tables: Tomasz Michniewski's "Simplified Evaluation Function" (Chess Programming Wiki).
- Perft reference counts: Chess Programming Wiki, "Perft Results".

## License

None. All rights reserved; source is public to read.
