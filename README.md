# BearCat Cards

Card games for the browser, starting with Klondike solitaire. Play with a standard deck, or one made from NASA's space pictures or calming nature photos.

## Features
- **Three decks to choose from** on the start screen:
  - **🃏 Standard**: a classic 52-card deck with its own kings, queens and jacks, and a red back with a paw on it. It works without an internet connection.
  - **🚀 NASA**: 12 space and Earth pictures, half from NASA's own sites and half from NASA's account on Unsplash.
  - **🌿 Zen**: 12 calming nature photos from Unsplash, the ones in Pale Blue's Zen mode.
- **Pictures are picked the way Photo Match picks them**: from the same list, with the same rules, a new set for every deck, and cheerful notes while they load. Tap a picture on the start screen to flip it over and see who took it, with links.
- **Make your deck** (NASA and Zen): pick the picture for the card backs. The faces stay classic unless you put pictures on the jacks, queens and kings, or on all 52 cards; then tap a card to change its picture, or mix them all up. Who took each picture is listed there too.
- **Lay the cards on a beautiful photo**: in **🎨 Table and music**, on the start screen or during a game, choose classic felt, one of six nature scenes or one of five NASA pictures, or ask for more. It works with every deck and shows who took the photo.
- **Background music**, in the same place: Rainy Lounge, Seaside Bossa, Garden Lo-fi, Morning Bebop and Still Water mix Rattle's jazz with Pale Blue's calming sounds. It's off until you choose one, has its own volume, stops while the game is out of sight, and needs no connection.
- **Klondike solitaire**: turn over 1 card (easier) or 3 (harder). Tap a card to send it to the best place it can go, or drag it. There's undo, hints, a score, a move count and a timer, and a Finish button once the rest plays itself. Win, and the cards leap off the table.
- **Keyboard**: Tab and Enter to play a card, D to turn over cards, U to undo, H for a hint, Esc to pause.
- Fits phones, tablets and computers, upright or on their side, and follows the Reduce Motion setting.
- Remembers your deck, table, music and choice of 1 or 3 cards on this device. A game in progress isn't saved: leaving the table ends it.

## Running it
There's nothing to build. In this folder, start a small web server:

```bash
python3 -m http.server 8002
```

Then open http://localhost:8002.

Run the tests (they need Node):

```bash
node --test
```

## Docs
- `CLAUDE.md`: shared project instructions for Codex and Claude
- `AGENTS.md`: Codex entry point to the shared instructions
- `DESIGN.md`: user goals, product personality, flows, accessibility and design acceptance
- `ARCHITECTURE.md`: how the parts fit together
- `ROADMAP.md`: what might come next
- `CHANGELOG.md`: what changed, by date
- `docs/adr/`: the big decisions and why we made them

These docs are mastered in Notion (Claude Projects › Project Docs, Project **BearCat Cards**).
