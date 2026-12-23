# BearCat Cards design

Notion is the master. Apply Scott's shared DESIGN-STANDARD.md in Project Docs under All projects; record product-specific decisions and evidence here.

## Users and purpose
Scott, and anyone he shares it with, who want a relaxed card game. The main action is dealing the cards: with the standard deck it's one tap from the start screen.

## Personality and delight
A friendly bear and cat on a green card table. The logo is the two of them on a pair of cards, and a paw sits on the back of the standard deck. The cards themselves stay classic, with kings, queens and jacks that read either way up. NASA decks play on a night-blue table and Zen decks on a soft green one. Cards fly out when dealt, a card with nowhere to go gives a small shake, and a win sends the whole deck bouncing off the table.

## Key flows and feedback
- **Standard deck:** choose 1 or 3 cards, deal, play.
- **NASA or Zen:** pictures pop in one by one with cheerful notes and a count, then make the deck, deal, play. The button waits until all 12 are ready.
- **Who took it:** tap a picture to flip it to its credits.
- **No connection:** a plain message says to check the connection and tap the deck again. The standard deck still works.
- **Paused, stuck or won:** the ✕ button and Esc pause the game, Hint says when it can't find a helpful move, and a win shows the score, moves and time with **Deal again**.

## Devices and adaptation
iPhone, iPad and computers, with touch, mouse or keyboard. Cards are sized to the window. On a phone held sideways the stock moves to the left edge and the four suit piles to the right, and the start screen becomes two columns.

## Accessibility and acceptance
- Everything can be played from the keyboard, with visible focus. The pictures' credits, the pause card and the table move focus in, and leaving puts it back.
- Cards say their names to screen readers, with the picture's title where there is one.
- Reduce Motion turns off the flying cards and the bouncing win.
- Suits differ by shape as well as colour.
- On a phone, cards are about 47 pixels wide: seven columns have to fit. The strip of a covered card is shorter than 44 pixels.

## Review evidence and open issues
**23 December 2026, first version, on localhost in a desktop browser with emulated sizes (not real devices):**
- Seen working: the start screen, deck designer and table at 375 × 812, 812 × 375 (table and start screen), 744 × 1133, 1133 × 744 (start screen and designer) and 1280 × 800.
- Played with real clicks: dragging a card, tapping a card, turning three cards. Also checked: Finish, the win card, pausing, going back to the start, the pictures' credits and focus returning after them.
- Losing the connection shows the message, and choosing the deck again recovers.
- 16 automated tests pass (the rules and the picture checks).

**Not checked yet:**
- iPhone 13 mini, iPad mini 6 and MacBook Air in Safari.
- Playing offline and from the Home Screen: the test browser wouldn't start the offline support.
- VoiceOver, larger text and Reduce Motion.
- Every contrast pair measured.
