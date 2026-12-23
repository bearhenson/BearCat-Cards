# BearCat Cards architecture

How BearCat Cards is put together, as of 23 December 2026. The README describes the features; this page is how the parts fit. Big choices and why we made them are in `docs/adr/`.

## The big picture
A static web app: plain HTML, CSS and JavaScript, with no build step, framework or server of its own. It runs locally for now and is ready for GitHub Pages.

## Parts
| Part | Files | What it does |
| --- | --- | --- |
| Home page | `index.html`, `styles.css`, `app.js` | Choosing a game and its level, and opening it |
| Games | `games.js` | Each game's name, levels, layout for any screen, and how-to-play |
| Rules | `solitaire-engine.js`, `solo-engines.js` | Klondike, and TriPeaks, Golf and Spider. No screen, so they can be tested. All answer the same calls |
| Table | `solitaire.js`, `solitaire.css` | One table for every game: dealing, taps, drags, hints, the clock and winning |
| Cards | `cards.js`, `cards.css` | How a card is drawn, front and back, at any size |
| Look and sound | `look.js` | The Make it yours panel (backs, faces, table, music), what was chosen, and the photo credits |
| Pictures | `pictures.js`, `my-pictures.js` | NASA and Unsplash photos with their credits, and the player's own pictures |
| Music | `music.js`, `jazz.js`, `zen-sound.js` | `music.js` mixes the jazz (`jazz.js`, from Rattle) with the calming sounds (`zen-sound.js`, the same file as Pale Blue · Web's). All made live, with no sound files |
| Shared pieces | `ui.js` | Buttons, icons, choices, panels and saving |
| Offline and Home Screen | `sw.js`, `manifest.webmanifest`, `icons/` | A saved copy of the app's files. Bump the version in `sw.js` with every change |
| Tests | `tests/` | The rules, and which pictures may be used |

## How data flows
1. `app.js` calls `Solitaire.open({ game })`.
2. The table looks the game up in `games.js`, makes its rules engine, and asks for a layout to fit the space it has. It asks again whenever the screen changes.
3. The table draws whatever the engine says. Cards get their two sides from `look.js`, which sends a "look" event when the player changes something, so a game in progress changes too.

## Adding a game
Write its rules with the calls listed at the top of `solo-engines.js`, add tests, then add an entry in `games.js`: name, levels, layout, scores and how to play.

## What it keeps
All on this device, and nothing is sent anywhere:
- `localStorage`, under names starting `bearcat-`: the game, each game's level, which instructions have been seen, the photos in use with their credits, the felt, and the music and its volume.
- IndexedDB (`bearcat-cards`): the player's own pictures, shrunk to at most 2,000 pixels.

## Outside services
| Service | Used for | Key needed |
| --- | --- | --- |
| Pale Blue · Web's photo list (`data/catalogue.json`) | Which NASA and nature photos there are | No |
| Unsplash and NASA image files | The photos themselves, linked directly | No |

## Dependencies
- No packages. Python 3 (or any web server) to run it locally, and Node to run the tests.
- **Pale Blue · Web** owns the photo list. Renaming its categories (`nasa`, `nasa-unsplash`, `zen-*`) or photo fields breaks the photos here, as it does in Photo Match.
- **Photo Match** is where Klondike's rules and the picture picking were copied from. The table and cards have since gone their own way (decision 0004).
- **Rattle** and **Pale Blue · Web** are where the music was copied from. Fixes there don't reach this project on their own (decision 0003).
