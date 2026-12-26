# BearCat Cards design

Notion is the master. Apply Scott's shared DESIGN-STANDARD.md in Project Docs under All projects; record product-specific decisions and evidence here.

## Users and purpose
Scott, and anyone Scott shares it with, who want a relaxed card game. The main action is playing: from the home page it's one tap.

## Personality and delight
A friendly bear and cat at a beautiful card table. The cards are the heart of it: ivory with serif numbers, fine gold lines, bear kings, cat queens, bearcat jacks and a paw print in every ace. The picture belongs on the back, like a souvenir deck. Cards fly out when dealt, a card with nowhere to go gives a small shake, streaks and finished suits get a cheer, and a win brings confetti, a fanfare, three hopping friends and the deck bouncing off the table. Cards make small, soft sounds as they shuffle, deal, turn and land. Against the computer you sit down with friends: Cleo the cat, Bruno the bear and Binx the bearcat, joined at the poker table by Juno, Otis, Pepper and Rusty.

## Key flows and feedback
- **Play:** pick a game from its picture, choose a level, play. The last choices are remembered.
- **Learn:** the first time a game is played, How to play opens over the table: the goal, three illustrated steps and a few tips. It's also on the home page and in the pause menu.
- **Against the computer:** one line on the table always says whose turn it is and what to do. In Gin, matched cards turn gold and the card just drawn has a ring. In Hearts, cards that can't be played are darker. In Cribbage, the pegs move on a wooden board, and each hand's points are counted for you and explained. In Poker, each seat shows its chips and last move, the winning five cards turn gold, and your hand is named for you. The computer waits a moment before each card so play is easy to follow, and waits while the game is paused. There's no undo, because it would show hidden cards.
- **Make it yours:** one panel with Backs, Faces, Table and Sound, and a live preview. It opens from the home page or a game, changes apply straight away, and the clock waits. Backs and tables use the same picker: Nature, Space or My pictures, which keeps every photo chosen so it can be used again.
- **Credits:** the photographer is named under the picker and in a small label on the table. The label opens Photo credits, with a link to every photo and photographer.
- **Stuck, lost or won:** Hint points at a helpful move and says so in words. In solitaire, running out of moves offers undo, the same deal or a new one. Spider says why it can't deal when a column is empty.
- **No connection:** cards and table fall back to the drawn back and felt, the player's own pictures and the music still work, and a message says how to try again.
- **Full screen:** a button at the top of the home page, with its name on wide screens, and beside Cards, table and sound in every game. In landscape at 300 CSS pixels high or less, **More** holds full screen, Cards, table and sound, and photo credits. Pause and play controls stay on the table. It fills the screen and turns into Exit full screen. If the browser can't, a panel gives the Home Screen steps. It's hidden in the Home Screen app.

## Devices and adaptation
iPhone 13 mini, iPad mini 6 and MacBook Air first, with touch, mouse or keyboard. Every game works out its own card size from the space it has. TriPeaks and Golf put the stock under the cards, or beside them when that allows bigger cards. On a phone held sideways the bars move to the left and right edges, Klondike's suit piles go down the right, and Spider's stock goes down the left. Below 78 pixels wide, cards show a bigger number and one large mark. Gin and Hearts show your hand in one row, or two on an upright phone. Poker seats up to seven others in rows along the top of a phone, or round an oval table where there's room.

## Accessibility and acceptance
- Everything can be played from the keyboard, with visible focus. Tab follows the piles or the order of the hand. Panels take focus and give it back. Resuming from Pause restores the previous control or playable card, with Pause as the fallback.
- Cards say their names to screen readers, with the photo's title where there is one. Hints, cheers and messages are announced.
- Reduce Motion turns off the flying cards, the confetti and the bouncing win.
- Suits differ by shape as well as color.
- On a photo table, the bars and empty piles get a dark tint so the writing stays readable over any picture.
- Buttons are at least 44 pixels. Cards can't always be: on an iPhone 13 mini held upright they're about 48 pixels wide in Klondike and Golf, 41 in TriPeaks and 32 in Spider, because ten columns have to fit. Sideways, Spider's cards are about 45. In a Hearts hand of 13, cards overlap: about 50 pixels of each show upright and about 42 sideways.

## Review evidence and open issues

**26 December 2026, Poker (before release), in a Chromium test browser with emulated sizes, not real devices:**

- Users: one person against 1–7 computer players, or up to eight people sharing one device. Acceptance: every seat, the shared cards, your hand and the betting buttons fit on one screen without scrolling at normal text size, and nobody's cards show while the device is passed.
- Seen at 375 × 629, 734 × 331, 734 × 260, 744 × 1133 and 1133 × 744, mostly with eight players: the home page choices, betting, raising, the hands being shown and the result. Also seen on a busy striped background on the phone, both ways up.
- A script played whole games through the real buttons at those sizes and 1328 × 730, with 2, 3, 5, 6 and 8 players and 1, 2 or 3 people, with no errors. No button was smaller than 44 pixels, and no face-up card showed during a handoff. It found seats and labels overlapping, which were fixed.
- At 200% text on an emulated phone, both ways up, the table scrolls and the game's own words don't overlap. The scores in the bar at the top crowd its buttons there.
- H and C work from the keyboard. Reduce Motion was on for the scripted games.
- The other eight games still open and start without errors, and a Cribbage handoff still works.
- All 77 Node tests pass, including 28 whole poker games with 2–8 players that keep every chip.
- Still pending: real iPhone 13 mini, iPad mini 6 and MacBook Air in Safari, VoiceOver, touch accuracy, measured contrast, and offline.

**26 December 2026, multiplayer release verification:**

- Scott approved merging and publishing. [PR #7](https://github.com/bearhenson/BearCat-Cards/pull/7) merged to `main` as `d0edb97`.
- All 61 Node tests passed on merged main. GitHub’s tests and [Pages deployment](https://github.com/bearhenson/BearCat-Cards/actions/runs/51960854837) succeeded.
- All 32 published app files, including service worker v14, matched the merged release byte for byte over HTTPS.
- A fresh Chromium browser loaded the real live site at 375 × 629 and verified four seats with mixed human/computer players, keyboard crib selection and private handoffs from Player 1 to Player 3, without JavaScript errors. This smoke check blocked service workers to test the current published files.
- The physical Safari, VoiceOver, touch accuracy, contrast, enlarged-text landscape and offline/Home Screen checks listed below remain pending. Scott approved release with these documented review gaps.

**26 December 2026, local multiplayer cribbage (before release):**

- Users: 2–4 people sharing one device, one person playing computer opponents or a partner, or spectators watching computer seats. Two and three players score individually; four use alternating teams (seats 1 + 3 versus 2 + 4). Any seat can be human or computer; choices are remembered.
- Private handoffs hide all human hands and clear hints immediately, then name the next player and require a reveal action. Only the active human can select cards. Public counting reveals all hands at the end as before.
- Acceptance checked in a local Chromium browser with emulated viewports (not physical devices): 375 × 629, 734 × 331, 734 × 260, 744 × 1133, 1133 × 744 and 1328 × 730. Inspected player setup, the three-track board, four-player partnerships, crib selection, handoff and results. Active cards stayed on screen; the four-player active cards measured about 46 CSS pixels wide in the shortest landscape viewport.
- Completed games through the actual table actions for all 28 human/computer seating combinations. Checked keyboard Enter for crib selection, hidden cards during handoff, focus on reveal, and that Gin, Blackjack, Hearts and Klondike still open without JavaScript errors.
- Enlarged text to 200% on an emulated portrait phone. The table reserves more space for the prompt and labels, replaces the decorative board with numeric scores, and scrolls when space is short. The hand and Rules/Hint controls remained readable. Reduced Motion was enabled during the browser review; peg transitions now respect it.
- All 61 Node tests passed, including 80 complete new three-/four-player games, team pegs and immediate wins, counting/dealer rotation, invalid crib choices and saved setup, hidden-hand independence of computer decisions, and private handoff rendering.
- Design follows the adaptable grouping and text-size guidance in [Apple layout guidance](https://developer.apple.com/design/human-interface-guidelines/layout) and clear labels and non-colour feedback in [Apple accessibility guidance](https://developer.apple.com/design/human-interface-guidelines/accessibility). This is local implementation evidence, not a WCAG conformance claim.
- Still pending: physical iPhone 13 mini, iPad mini 6 and MacBook Air Safari review; VoiceOver, actual touch accuracy, every contrast pair, enlarged-text landscape and offline/Home Screen verification. These are review gaps for Scott’s release decision. Network multiplayer, custom player names and saving an unfinished game were not added.

**25 December 2026, release verification:**
- Scott approved release; [PR #5](https://github.com/bearhenson/BearCat-Cards/pull/5) merged as `c32dc98`. GitHub’s changelog check and all 56 Node tests passed; tests also passed on merged main.
- GitHub Pages deployment succeeded. All 32 live app files, including service worker v13, matched the merged release byte for byte over HTTPS.
- No new rendered or physical-device review was performed during release. The pre-release evidence and open Safari, touch and VoiceOver checks below still apply.

**25 December 2026, opponent card placement, compact landscape and keyboard navigation (before release):**
- Reproduced in the released build in Gin Rummy, Blackjack, Hearts and Cribbage. The layout helper for panels and controls had the same name as the shared card movement method.
- The new renderer test reproduces the missing card positions on the original code and verifies the deal positions and played-card layering with the repair. All 56 Node tests pass.
- In the Mac’s in-app browser, all eight games opened at 375 × 629, 734 × 331, 734 × 260, 744 × 1133, 1133 × 744 and 1328 × 730. At 734 × 260, the visible table controls fit and More opened customization and the linked photo credits.
- Played the opening draw and discard in Gin, bet and stood in Blackjack, passed three Hearts cards, and put two cards in Cribbage’s crib. Verified the Klondike Tab order and that Esc to pause and resume returns focus to the same card.
- Physical iPhone touch accuracy in Spider, native Safari safe areas, and VoiceOver remain to be checked.

**24 December 2026, another card flashing when one is played (before release):**
- Scott saw it in Klondike on a Mac. Every card was lifted at each move, not only the one moving, because the browser rounds positions and the code took that for movement. The card underneath jumped in front of the one being played.
- Every frame of nine Klondike moves was recorded in a Chromium test browser at 1328 × 730, before and after: the played card now stays on top.
- By script, only moving cards were lifted, in one move of each solitaire game and a few turns of each game against the computer, with no errors. A real drag went back to its place.
- Not checked: Scott's own browser, and Safari.

**24 December 2026, Full screen button (before release), with emulated sizes, not real devices:**
- All eight games at 375 × 629 and 734 × 331: the top bar fits, with every label on one line. Seen in Hearts, and in Gin at 744 × 1133 and 1024 × 768. The home page was seen at 375 × 629, 734 × 331, 744 × 1133, 1024 × 700 and 1328 × 730.
- The Mac's Safari engine without full screen support shows the Home Screen steps.
- With a stand-in for the browser's answer, the button switches both ways in all eight games and stays in step with the home page's, a refusal shows the steps, and the Home Screen app hides the button.
- Not checked: really filling the screen, because the test browser never answered the request. On an iPad, check that Safari's own close button doesn't cover Pause and that dragging cards down doesn't leave full screen.

**24 December 2026, face-down cards showing through:**
- Scott saw it on an iPad mini 6. The front of a face-down card is now not drawn at all, instead of relying on Safari to hide it.
- Checked in the Mac's Safari engine at 744 × 1133: just after the deal, no face-down card in any of the eight games had its front drawn, and no face-up card was missing its front. Scott then played a whole game with the fix and confirmed it looks right.

**23 December 2026, released at https://bearhenson.github.io/BearCat-Cards/, in a desktop browser with an emulated size, not a real device:**
- Every app file on the site matched the merged one. The home page was seen at 375 × 629, all eight games dealt their cards with no errors, and the photo list loaded.

**23 December 2026, Cribbage, sounds, celebration and My pictures (before release), in a desktop browser with emulated sizes, not real devices:**
- Seen: Cribbage at 375 × 629, 734 × 331, 744 × 1133 and 1133 × 744, and on a photo table at 375 × 629. The home page at 375 × 629, 734 × 331, 744 × 1133 and 1280 × 800.
- A script played four whole Cribbage games at 375 × 629, sped up, with no errors and every card on screen. A card can be chosen for the crib from the keyboard.
- Music: on the plain http Wi-Fi address, Garden Lo-fi and Still Water both play. Levels were measured, not judged by ear.
- Card sounds: each one measured without distortion, and Klondike's shuffle, deal, turn and win each make theirs. Pausing, resizing and changing the look stay quiet.
- The celebration after winning at Klondike and Cribbage. With Reduce Motion simulated, there's no confetti.
- My pictures: photos from Nature, Space and a file were still there after a reload, and were used again on the backs, the table and the faces. Removing one works, and photos that can't load show a message.
- After the shared table changed, a script played a few moves of all the other games with no errors.
- 55 automated tests pass, including 120 whole Cribbage games the computer plays against itself.

**23 December 2026, Gin Rummy, Blackjack and Hearts (before release), in a desktop browser with emulated sizes, not real devices:**
- Seen: all three games at 375 × 629, 734 × 331, 744 × 1133 and 1133 × 744; the home page at 375 × 629, 734 × 331, 744 × 1133 and 1280 × 800; Hearts at 1280 × 800.
- Seen at 375 × 629: How to play for all three, winning at Hearts, and running out of Blackjack chips. On a photo table: Gin and Hearts both ways up on the phone.
- A script played a whole game of each at 375 × 629, sped up, with no errors. In spot checks along the way, every card stayed on screen and no game button was smaller than 44 pixels. This was after fixing a bug where a quick tap in Hearts could stop the game.
- Hearts from the keyboard: Enter, H and Esc work, and the computer waits while the game is paused.
- Solitaire after its table was split: 12 moves, undo and pausing in each game by script, a win, and a real drag in Klondike. Changing the card backs during Gin kept the hand.
- 45 automated tests pass, including whole games the computer plays against itself.

**23 December 2026, four games, new cards, own pictures and credits (before release), in a desktop browser with emulated sizes, not real devices:**
- Seen: the home page at 375 × 629, 734 × 331, 744 × 1133 and 1133 × 744. All four games at 375 × 629 and 734 × 331 (iPhone 13 mini in Safari), and at 744 × 1133 and 1133 × 744 (iPad mini 6); Klondike at 1280 × 800.
- Seen: the four parts of Make it yours, Photo credits, How to play, pausing, winning and running out of moves, mostly at phone size.
- Played with a real click, and by script: a drag, dealing and undo from the keyboard, Spider refusing to deal, Esc, and the clock waiting while a panel is open.
- Every card stayed on screen through a game of each kind at 375 × 629. No button smaller than 44 pixels at 734 × 331.
- Own pictures: adding, a file that isn't a picture, keeping them after a reload, and removing one in use. A lost connection shows the message, and trying again works.
- 26 automated tests pass.

**Earlier the same day:** all five music mixes play without distortion at the starting volume. Levels were measured, not judged by ear.

**Not checked yet:**
- iPhone 13 mini, iPad mini 6 and MacBook Air in Safari, including the safe areas around the notch.
- How the music and card sounds sound to a person, and what an iPhone plays with its silent switch on.
- Playing offline and from the Home Screen: the test browser wouldn't start the offline support.
- VoiceOver, larger text and Reduce Motion, in any game.
- Every contrast pair measured.
