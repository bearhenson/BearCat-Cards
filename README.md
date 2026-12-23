# BearCat Cards

Four solitaire games for the browser, with beautiful photos on the cards and the table, and jazzy, calming music.

## Features
- **Four games**, chosen from pictures on the home page:
  - **Klondike**: turn over 1 card (easier) or 3 (harder), with a Finish button once the rest plays itself.
  - **TriPeaks**: clear three peaks by going one up or one down, with bigger points for longer streaks.
  - **Golf**: clear seven columns the same way. Kings and aces can connect (easier) or not (harder).
  - **Spider**: line up eight whole suits, with 1, 2 or 4 suits in the deck.
- **How to play**: illustrated instructions for each game, shown the first time you play it, and always on the home page and in the pause menu.
- **Hand-drawn cards**: bear kings, cat queens and bearcat jacks, each suit with its own robes, and a paw print in every ace. Small screens get bigger numbers and simpler pictures.
- **Photos on the card backs**, with a sunset lake to start with. Choose nature from Unsplash, space from NASA, your own pictures, or the crimson and gold BearCat back.
- **Photos on the faces too, if you like**: on the jacks, queens and kings or on every card. Tap a card to change its picture, or mix them all up.
- **Lay the cards on a photo**: nature, space or your own, or green, midnight or wine felt.
- **Your own pictures**: add up to 24. They're kept only on your device and never uploaded.
- **Photo credits**: a small label during the game names the photographers. Tap it for every photo in use, with links.
- **Background music**: Rainy Lounge, Seaside Bossa, Garden Lo-fi, Morning Bebop and Still Water mix Rattle's jazz with Pale Blue's calming sounds. It's off until you choose one, has its own volume, stops while the game is out of sight, and needs no connection.
- **Easy to play**: tap a card to send it to the best place it can go, or drag it. There's undo, hints and a timer. Win, and the cards leap off the table; run out of moves, and you can undo, try the deal again or get a new one.
- **Keyboard**: Tab and Enter to play a card, D to turn over cards, U to undo, H for a hint, Esc to pause.
- Fits phones, tablets and computers, upright or on their side, and follows the Reduce Motion setting.
- Remembers your game, its level, and how everything looks and sounds on this device. A game in progress isn't saved: leaving the table ends it.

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
