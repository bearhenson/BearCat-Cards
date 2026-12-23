# BearCat Cards design

Notion is the master. Apply Scott's shared DESIGN-STANDARD.md in Project Docs under All projects; record product-specific decisions and evidence here.

## Users and purpose
Scott, and anyone he shares it with, who want a relaxed card game. The main action is dealing the cards: with the standard deck it's one tap from the start screen.

## Personality and delight
A friendly bear and cat on a green card table. The logo is the two of them on a pair of cards, and a paw sits on the back of the standard deck. The cards themselves stay classic, with kings, queens and jacks that read either way up. In NASA and Zen decks the picture belongs on the back, like a real souvenir deck, and pictures on the faces are a choice. NASA decks play on a night-blue table and Zen decks on a soft green one, or any deck can be laid on a photo. Cards fly out when dealt, a card with nowhere to go gives a small shake, and a win sends the whole deck bouncing off the table.

## Key flows and feedback
- **Standard deck:** choose 1 or 3 cards, deal, play.
- **NASA or Zen:** pictures pop in one by one with cheerful notes and a count, then make the deck, deal, play. The button waits until all 12 are ready.
- **Who took it:** tap a picture to flip it to its credits.
- **Table and music:** one 🎨 panel, on the start screen and in the game's top bar. Choices apply straight away behind the panel, and the game's clock waits while it's open. Felt and no music are the starting point. If a photo can't load, the table stays as it was and a message says so.
- **No connection:** a plain message says to check the connection and tap the deck again. The standard deck still works.
- **Paused, stuck or won:** the ✕ button and Esc pause the game, Hint says when it can't find a helpful move, and a win shows the score, moves and time with **Deal again**.

## Devices and adaptation
iPhone, iPad and computers, with touch, mouse or keyboard. Cards are sized to the window. On a phone held sideways the stock moves to the left edge and the four suit piles to the right, and the start screen becomes two columns.

## Accessibility and acceptance
- Everything can be played from the keyboard, with visible focus. The pictures' credits, the pause card and the table move focus in, and leaving puts it back.
- Cards say their names to screen readers, with the picture's title where there is one.
- Reduce Motion turns off the flying cards and the bouncing win.
- Suits differ by shape as well as colour.
- On a photo table, the bars and empty piles get a dark tint so the writing stays readable over any picture.
- On a phone, cards are about 47 pixels wide: seven columns have to fit. The strip of a covered card is shorter than 44 pixels.

## Review evidence and open issues
**23 December 2026, first version, on localhost in a desktop browser with emulated sizes (not real devices):**
- Seen working: the start screen, deck designer and table at 375 × 812, 812 × 375 (table and start screen), 744 × 1133, 1133 × 744 (start screen and designer) and 1280 × 800.
- Played with real clicks: dragging a card, tapping a card, turning three cards. Also checked: Finish, the win card, pausing, going back to the start, the pictures' credits and focus returning after them.
- Losing the connection shows the message, and choosing the deck again recovers.
- 16 automated tests pass (the rules and the picture checks).

**23 December 2026, picture backs, table photos and music (local, not released), in a desktop browser with emulated sizes:**
- Seen working: the deck designer at 375 × 812, 744 × 1133 and 1280 × 800; a game on a photo table at those sizes and 812 × 375; the Table and music panel at 375 × 812, 812 × 375 and 1280 × 800.
- Checked by script: the three choices for the faces, a lost connection and a photo that won't load, going back to felt, and the clock waiting while the panel is open.
- All five mixes play, with no distortion at the starting volume, and stop when switched off. Levels were measured, not judged by ear.
- 17 automated tests pass.

**Not checked yet:**
- How the music sounds to a person, and on an iPhone or iPad speaker.
- iPhone 13 mini, iPad mini 6 and MacBook Air in Safari.
- Playing offline and from the Home Screen: the test browser wouldn't start the offline support.
- VoiceOver, larger text and Reduce Motion.
- Every contrast pair measured.
