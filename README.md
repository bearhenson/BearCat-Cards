# BearCat Cards

Nine card games for the browser, four of solitaire and five against the computer, with beautiful photos on the cards and the table, and jazzy, calming music.

**Play it:** https://bearhenson.github.io/BearCat-Cards/

## Features
- **Four games on your own**, chosen from pictures on the home page:
  - **Klondike**: turn over 1 card (easier) or 3 (harder), with a Finish button once the rest plays itself.
  - **TriPeaks**: clear three peaks by going one up or one down, with bigger points for longer streaks.
  - **Golf**: clear seven columns the same way. Kings and aces can connect (easier) or not (harder).
  - **Spider**: line up eight whole suits, with 1, 2 or 4 suits in the deck.
- **Five games against the computer**, on the same page:
  - **Gin Rummy**: match your cards before Cleo the cat does. Matched cards turn gold. Play to 50 or 100 points.
  - **Blackjack**: get closer to 21 than Bruno the bear, and turn 500 chips into 1,000. You can double and split. The chips are only for fun.
  - **Hearts**: dodge the points against Cleo, Bruno and Binx the bearcat. Play to 50 or 100 points.
  - **Cribbage**: 2–4 players, with any mix of humans and computers. Three play individually; four play in partnerships. Humans share the device with private handoffs. Play to 61 or 121 on a pegging board, with automatic counting.
  - **Poker**: no-limit Texas Hold'em for 2–8 players, any number of them people sharing the device with private handoffs. Everyone starts with 1,000 chips, the blinds go up every 5 or 10 hands, and the last one with chips wins. Up to seven regulars, each with their own style. The chips are only for fun.
- **Fair opponents**: the computer never looks at your cards.
- **How to play**: illustrated instructions for each game, shown the first time you play it, and always on the home page and in the pause menu.
- **Hand-drawn cards**: bear kings, cat queens and bearcat jacks, each suit with its own robes, and a paw print in every ace. Small screens get bigger numbers and simpler pictures.
- **Photos on the card backs**, with a sunset lake to start with. Choose nature from Unsplash, space from NASA, your own pictures, or the crimson and gold BearCat back.
- **Photos on the faces too, if you like**: on the jacks, queens and kings or on every card. Tap a card to change its picture, or mix them all up.
- **Lay the cards on a photo**: nature, space or your own, or green, midnight or wine felt.
- **My pictures**: every photo you choose for the backs or the table is kept in one place to use again, whether it's from Unsplash, NASA or your own library. Add up to 24 of your own. They stay on your device and are never uploaded.
- **Photo credits**: a small label during the game names the photographers. Tap it for every photo in use, with links.
- **Background music**: Rainy Lounge, Seaside Bossa, Garden Lo-fi, Morning Bebop and Still Water mix Rattle's jazz with Pale Blue's calming sounds. It's off until you choose one, has its own volume, stops while the game is out of sight, and needs no connection.
- **Card sounds**: hear the cards shuffle, deal, turn and land. Turn them off under Cards, table and sound.
- **Easy to play**: tap a card to send it to the best place it can go, or in solitaire drag it. Every game has hints, and solitaire has undo and a timer. Win, and there's confetti, a fanfare and a count of your wins as the cards leap off the table; run out of moves in solitaire, and you can undo, try the deal again or get a new one.
- **Keyboard**: Tab follows the piles or your hand, and Enter plays a card. H gives a hint and Esc pauses or resumes. Resuming returns you to the card you were on when it’s still playable. In solitaire, D turns over cards and U undoes. In poker, F folds, C checks or calls and R raises.
- **Full screen**: a button on the home page and at the top of every game, or on the game's left edge on a phone held sideways. In short landscape windows, open **More** for full screen, cards, table and sound, and photo credits. Where the browser can't fill the screen, it explains how to add the game to the Home Screen. The Home Screen app doesn't show the button, because it has no browser bars.
- Fits phones, tablets and computers, upright or on their side, and follows the Reduce Motion setting.
- Remembers your game, its level, and how everything looks and sounds on this device. A game in progress isn't saved: leaving the table ends it, Blackjack and Poker chips included.

## Running it
There's nothing to build. In this folder, start a small web server:

```bash
python3 -m http.server 8002
```

Then open http://localhost:8002. The browser keeps a saved copy of the app, so after changing a file, bump the version in `sw.js` and reload twice.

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
