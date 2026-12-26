# BearCat Cards architecture

How BearCat Cards is put together, as of 26 December 2026. The README describes the features; this page is how the parts fit. Big choices and why we made them are in `docs/adr/`.

## The big picture
A static web app: plain HTML, CSS and JavaScript, with no build step, framework or server of its own. GitHub Pages serves it from `main` at https://bearhenson.github.io/BearCat-Cards/, so whatever is merged goes live a minute or so later.

## Parts
| Part | Files | What it does |
| --- | --- | --- |
| Home page | `index.html`, `styles.css`, `app.js` | Choosing a game and its level, and opening it |
| Games | `games.js` | Each game's name, levels, layout for any screen, and how-to-play |
| Solitaire rules | `solitaire-engine.js`, `solo-engines.js` | Klondike, and TriPeaks, Golf and Spider. No screen, so they can be tested. All answer the same calls |
| Rules against the computer | `gin-engine.js`, `blackjack-engine.js`, `hearts-engine.js`, `cribbage-engine.js`, `poker-engine.js` | The rules, the computer's choices and the hints. No screen, so whole games can be tested |
| What every table shares | `table.js` | The bars, cards, messages, pausing, the keyboard and the winning celebration |
| Solitaire table | `solitaire.js`, `solitaire.css` | One table for every solitaire game: dealing, taps, drags, hints, the clock and winning |
| Tables against the computer | `versus.js`, `versus.css` | Taking turns, the other players, and the end of each hand in Gin Rummy, Blackjack, Cribbage, Hearts and Poker |
| Cards | `cards.js`, `cards.css` | How a card is drawn, front and back, at any size |
| Look and sound | `look.js` | The Make it yours panel (backs, faces, table, sound), what was chosen, and the photo credits |
| Pictures | `pictures.js`, `my-pictures.js` | NASA and Unsplash photos with their credits, and My pictures: the player's own pictures and every photo they've chosen |
| Music | `music.js`, `jazz.js`, `zen-sound.js` | `music.js` mixes the jazz (`jazz.js`, from Rattle) with the calming sounds (`zen-sound.js`, the same file as Pale Blue · Web's). All made live, with no sound files. On a plain http page, where browsers leave out the usual way to run the calming sounds, it runs them an older way |
| Card sounds | `sounds.js` | Shuffling, dealing, turning, moving, pegging and winning, made live |
| Shared pieces | `ui.js` | Buttons, icons, choices, panels, full screen and saving |
| Offline and Home Screen | `sw.js`, `manifest.webmanifest`, `icons/` | A saved set of the app's files, always used as a whole so old and new never mix. Bump the version in `sw.js` with every change, or players won't get it; an update shows the next time the app is opened |
| Tests | `tests/` | The rules, which pictures may be used, the saved set of files, and opponent card positioning and layering. GitHub runs them on every pull request, and checks that the version in `sw.js` went up if the app changed (`.github/workflows/tests.yml`) |

## How data flows
1. `app.js` calls `Solitaire.open({ game })`, or `Versus.open({ game })` for a game against the computer.
2. The table looks the game up in `games.js`, makes its rules engine, and asks for a layout to fit the space it has. It asks again whenever the screen changes.
3. The table draws whatever the engine says. Cards get their two sides from `look.js`, which sends a "look" event when the player changes something, so a game in progress changes too.

Cribbage’s multiplayer update (decision 0006, released 26 December 2026) reuses `versus.js`. The engine tracks seats independently of scoring tracks: three players score individually and four use two alternating teams. The table reads the saved seat types, runs computer turns and reveals one human hand at a time behind a named handoff screen.

Poker (decision 0007) uses the same handoff, which now lives in the part of `versus.js` every game shares. Its engine keeps the betting, side pots and finishing places. The computer estimates its chances by dealing the unseen cards at random a few hundred times.
## Adding a game
**Solitaire:** write its rules with the calls listed at the top of `solo-engines.js`, add tests, then add an entry in `games.js`: name, levels, layout, scores and how to play.

**Against the computer:** write its rules and the computer's choices as an engine, add tests, add an entry in `games.js` marked `computer: true`, and add its table to `versus.js` (decision 0005).

## What it keeps
All on this device, and nothing is sent anywhere:
- `localStorage`, under names starting `bearcat-`: the game, each game's level, which instructions have been seen, the photos in use with their credits, the felt, the card sounds, the music and its volume, the number of wins at each game, and the cribbage seat configuration (`cribbage-seats`, a validated array of 2–4 human/computer choices; released 26 December 2026), and how many players and people sit at the poker table (`poker-seats`).
- IndexedDB (`bearcat-cards`): the player's own pictures, shrunk to at most 2,000 pixels, and the details and credit of each NASA and Unsplash photo they chose. Those photos still load from the web.

## Outside services
| Service | Used for | Key needed |
| --- | --- | --- |
| Pale Blue · Web's photo list (`data/catalogue.json`) | Which NASA and nature photos there are | No |
| Unsplash and NASA image files | The photos themselves, linked directly | No |

## Dependencies
- No packages. Python 3 (or any web server) to run it locally, and Node to run the tests.
- **Pale Blue · Web** owns the photo list. Renaming its categories (`nasa`, `nasa-unsplash`, `zen-*`) or photo fields breaks the photos here, as it does in Photo Match.
- **Photo Match** is where Klondike's rules and the picture picking were copied from. The table and cards have since gone their own way (decisions 0004 and 0005).
- **Rattle** and **Pale Blue · Web** are where the music was copied from. Fixes there don't reach this project on their own (decision 0003).
