# Decision records

Short notes on the big choices in BearCat Cards: what we decided, why, and what it costs us. One file per decision, numbered in order. When a decision changes, write a new record that replaces the old one, and mark the old one "Replaced by" the new number rather than deleting it.

| No. | Decision | Status |
| --- | --- | --- |
| 0001 | `0001-docs-in-notion.md`: the docs are mastered in Notion and the standard set is kept current | Accepted |
| 0002 | `0002-cards-from-photo-match.md`: solitaire and the picture picking are copied from Photo Match | Accepted |
| 0003 | `0003-music-from-rattle-and-pale-blue.md`: the background music is copied from Rattle and Pale Blue · Web | Accepted |
| 0004 | `0004-one-table-for-every-game.md`: every solitaire game shares one table, and the cards go their own way from Photo Match's | Accepted |
| 0005 | `0005-games-against-the-computer.md`: games against the computer have their own table, and the computer plays fairly | Accepted |
| 0006 | `0006-local-multiplayer-cribbage.md`: 2–4 local players, mixed humans/computers and alternating partnerships | Accepted · Released 2026-12-26 |
| 0007 | `0007-poker-for-eight.md`: poker is no-limit Texas Hold'em for 2–8, played until one player has every chip | Accepted |

## Writing a new one

Name it `docs/adr/NNNN-short-title.md` with the next number, create its Project Docs page in Notion first, and add a row above. Each record has:
- a title with its number, and a line with the date and status (Proposed, Accepted, or Replaced by NNNN)
- **Context:** the problem and what pushed us to decide
- **Decision:** what we chose, in a sentence or two
- **Consequences:** what gets easier, what gets harder, and what we gave up
