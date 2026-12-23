# BearCat Cards design

Notion is the master. Apply Scott's shared DESIGN-STANDARD.md in Project Docs under All projects; record product-specific decisions and evidence here.

## Users and purpose
Scott, and anyone Scott shares it with, who want a relaxed card game. The main action is playing: from the home page it's one tap.

## Personality and delight
A friendly bear and cat at a beautiful card table. The cards are the heart of it: ivory with serif numbers, fine gold lines, bear kings, cat queens, bearcat jacks and a paw print in every ace. The picture belongs on the back, like a souvenir deck. Cards fly out when dealt, a card with nowhere to go gives a small shake, streaks and finished suits get a cheer, and a win sends the deck bouncing off the table.

## Key flows and feedback
- **Play:** pick a game from its picture, choose a level, play. The last choices are remembered.
- **Learn:** the first time a game is played, How to play opens over the table: the goal, three illustrated steps and two tips. It's also on the home page and in the pause menu.
- **Make it yours:** one panel with Backs, Faces, Table and Music, and a live preview. It opens from the home page or a game, changes apply straight away, and the clock waits. Backs and tables use the same picker: Nature, Space or My pictures.
- **Credits:** the photographer is named under the picker and in a small label on the table. The label opens Photo credits, with a link to every photo and photographer.
- **Stuck, lost or won:** Hint points at a helpful move and says so in words. Running out of moves offers undo, the same deal or a new one. Spider says why it can't deal when a column is empty.
- **No connection:** cards and table fall back to the drawn back and felt, the player's own pictures and the music still work, and a message says how to try again.

## Devices and adaptation
iPhone 13 mini, iPad mini 6 and MacBook Air first, with touch, mouse or keyboard. Every game works out its own card size from the space it has. TriPeaks and Golf put the stock under the cards, or beside them when that allows bigger cards. On a phone held sideways the bars move to the left and right edges, Klondike's suit piles go down the right, and Spider's stock goes down the left. Below 78 pixels wide, cards show a bigger number and one large mark.

## Accessibility and acceptance
- Everything can be played from the keyboard, with visible focus. Panels take the focus and give it back.
- Cards say their names to screen readers, with the photo's title where there is one. Hints, cheers and messages are announced.
- Reduce Motion turns off the flying cards and the bouncing win.
- Suits differ by shape as well as color.
- On a photo table, the bars and empty piles get a dark tint so the writing stays readable over any picture.
- Buttons are at least 44 pixels. Cards can't always be: on an iPhone 13 mini held upright they're about 48 pixels wide in Klondike and Golf, 41 in TriPeaks and 32 in Spider, because ten columns have to fit. Sideways, Spider's cards are about 45.

## Review evidence and open issues
**23 December 2026, four games, new cards, own pictures and credits (local, not released), in a desktop browser with emulated sizes, not real devices:**
- Seen: the home page at 375 × 629, 734 × 331, 744 × 1133 and 1133 × 744. All four games at 375 × 629 and 734 × 331 (iPhone 13 mini in Safari), and at 744 × 1133 and 1133 × 744 (iPad mini 6); Klondike at 1280 × 800.
- Seen: the four parts of Make it yours, Photo credits, How to play, pausing, winning and running out of moves, mostly at phone size.
- Played with a real click, and by script: a drag, dealing and undo from the keyboard, Spider refusing to deal, Esc, and the clock waiting while a panel is open.
- Every card stayed on screen through a game of each kind at 375 × 629. No button smaller than 44 pixels at 734 × 331.
- Own pictures: adding, a file that isn't a picture, keeping them after a reload, and removing one in use. A lost connection shows the message, and trying again works.
- 26 automated tests pass.

**Earlier the same day:** all five music mixes play without distortion at the starting volume. Levels were measured, not judged by ear.

**Not checked yet:**
- iPhone 13 mini, iPad mini 6 and MacBook Air in Safari, including the safe areas around the notch.
- How the music sounds to a person.
- Playing offline and from the Home Screen: the test browser wouldn't start the offline support.
- VoiceOver, larger text and Reduce Motion.
- Every contrast pair measured.
