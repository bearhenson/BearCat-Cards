# BearCat Cards architecture

How BearCat Cards is put together, as of 23 December 2026. The README describes the features; this page is how the parts fit. Big choices and why we made them are in `docs/adr/`.

## The big picture
A static web app: plain HTML, CSS and JavaScript, with no build step, framework or server of its own. It runs locally for now and is ready for GitHub Pages.

## Parts
| Part | Files | What it does |
| --- | --- | --- |
| Start screen | `index.html`, `styles.css`, `app.js` | Choosing a deck, the pictures and their credits, and opening the game |
| Pictures | `pictures.js` | Picks and checks 12 NASA or Zen pictures, and writes their credits. Any game can use it |
| Rules | `solitaire-engine.js` | Klondike's rules, hints and scoring, with no screen. The same file as Photo Match's |
| Table | `solitaire.js`, `solitaire.css` | The cards (standard and picture), the deck designer, and the table with its taps and drags |
| Offline and Home Screen | `sw.js`, `manifest.webmanifest`, `icons/` | A saved copy of the app's files. Bump the version in `sw.js` with every change |
| Tests | `tests/` | The rules, and which pictures may be used |

## How data flows
1. `app.js` asks `Pictures.loadSet()` for 12 loaded pictures when NASA or Zen is chosen.
2. **Deal the cards** or **Make your deck** calls `Solitaire.open({ photos })`. No photos means a standard deck, which goes straight to the table; photos open the deck designer first.
3. The table draws whatever the rules in `solitaire-engine.js` say, and calls `onClose` when the player leaves.

## What it keeps
`localStorage` on this device: the chosen deck (`bearcat-deck`), 1 or 3 cards (`solitaire-draw`), and pictures on the court cards or every card (`solitaire-style`). Nothing else, and nothing is sent anywhere.

## Outside services
| Service | Used for | Key needed |
| --- | --- | --- |
| Pale Blue · Web's photo list (`data/catalogue.json`) | Which NASA and Zen pictures there are | No |
| Unsplash and NASA image files | The pictures themselves, linked directly | No |

## Dependencies
- No packages. Python 3 (or any web server) to run it locally, and Node to run the tests.
- **Pale Blue · Web** owns the photo list. Renaming its categories (`nasa`, `nasa-unsplash`, `zen-*`) or photo fields breaks the NASA and Zen decks here, as it does in Photo Match.
- **Photo Match** is where the solitaire and the picture code were copied from. Fixes don't travel between the two on their own (decision 0002).
