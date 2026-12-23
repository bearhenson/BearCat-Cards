# 0004. Every solitaire game shares one table

Date: 2026-12-23 · Status: Accepted

## Context
Scott asked for TriPeaks, Golf and Spider, more beautiful cards, and layouts that suit an iPhone 13 mini and an iPad mini 6 both ways up. The table copied from Photo Match (decision 0002) only knew Klondike and made its own cards.

## Decision
Every game plays on one table (`solitaire.js`). A game is a rules engine plus an entry in `games.js` with its layout, levels, scores and instructions. The cards (`cards.js`) and the choices about how things look (`look.js`) are separate, so every game shares them. The player's own pictures are kept in the browser's IndexedDB and never uploaded.

## Consequences
- A new solitaire game gets taps, drags, hints, undo, photos, music and credits without new code for them.
- The table and cards no longer match Photo Match's, so fixes can't be copied straight across. Klondike's rules (`solitaire-engine.js`) are still the same file, and the picture picking in `pictures.js` is still close.
- A card game that isn't solitaire, with other players, will need its own table.
- Clearing the browser's data removes the player's own pictures from the game.
