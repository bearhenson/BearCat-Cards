# 0005. Games against the computer have their own table

Date: 2026-12-23 · Status: Accepted

## Context
Scott asked for Gin Rummy, Blackjack and Hearts against the computer. The shared solitaire table (decision 0004) has one player, undo and dragging between piles, and none of those fit a game with turns and hidden hands.

## Decision
The parts every table needs (bars, cards, messages, pausing and the keyboard) moved out of `solitaire.js` into `table.js`. Solitaire and the games against the computer each build on it, the second in `versus.js`. Each new game has a rules engine that also makes the computer's choices and the player's hints.

The computer plays fairly: it decides only from its own cards and the ones everyone has seen. There's no undo, because it would show hidden cards. Blackjack chips are only for fun, with no way to buy any.

House rules where families differ:
- **Gin Rummy:** whoever goes first may take the face-up card or draw. Gin and an undercut are each worth 25 extra, and the loser of a hand goes first in the next.
- **Blackjack:** one deck, shuffled for every hand. Bruno stands on every 17, a blackjack pays 3 to 2, and a pair can be split once.
- **Hearts:** pass left, right, across, then keep. No points on the first trick, and shooting the moon gives the others 26 each.
- **Cribbage** (added later the same day): originally two players, to 61 or 121; extended to local 2–4 player games by decision 0006 (multiplayer feature branch, release pending). The first dealer is random, every point is counted for you, and the game ends the moment someone reaches the target. Winning by 31 or more is a skunk, which is only for bragging.

## Consequences
- Another game against the computer gets photos, music, credits, instructions and hints without new code for them.
- A change to `table.js` reaches every game, so check a solitaire game and a computer game after one.
- The computer has one level of skill. Easier or harder players would be new work.
- Leaving the table ends the game, Blackjack chips included.
