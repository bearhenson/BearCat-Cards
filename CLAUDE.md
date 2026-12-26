# BearCat Cards: shared instructions for Codex and Claude

## What this is
A home for card games in the browser: Klondike, TriPeaks, Golf and Spider solitaire, and Gin Rummy, Blackjack, Cribbage and Hearts against the computer, so far. Cribbage also supports 2–4 players with any mix of local humans and computers (implemented on the multiplayer feature branch; release pending review). Photos from NASA, Unsplash or the player go on the card backs, the table and, as a choice, the faces. Scott plans many more card games here.

## Hard constraints
- Plain HTML, CSS and JavaScript: no build step, framework or packages.
- Every NASA and Unsplash picture keeps its credit and links, and Unsplash links keep their referral tags.
- Bump the version in `sw.js` with every change to the app's files, and list new files there.
- The player's own pictures never leave the device.
- `solitaire-engine.js` and `pictures.js` came from Photo Match, and `solitaire.js` started there. When you fix something in them, check whether Photo Match needs the same fix, and tell Scott (decisions 0002 and 0004). The same goes for `jazz.js` (from Rattle) and `zen-sound.js` (from Pale Blue · Web), decision 0003.
- **No secrets in any file.** Keys and tokens come from the environment or a secret store, never from the repo.
- **Keep `README.md` current.** Every change that adds, removes or changes a feature also updates the Features list in `README.md`, in the same commit.

## Map
- `index.html`, `styles.css`, `app.js`: the home page
- `games.js`: each game's name, levels, layout and how-to-play; add new games here
- `solitaire-engine.js`, `solo-engines.js`: the solitaire rules, with no screen
- `gin-engine.js`, `blackjack-engine.js`, `hearts-engine.js`, `cribbage-engine.js`: the rules, the computer's choices and the hints, with no screen. The computer decides only from cards it's allowed to see (decision 0005)
- `table.js`: what every table shares: bars, cards, messages, pausing and the keyboard
- `solitaire.js`, `solitaire.css`: the solitaire table
- `versus.js`, `versus.css`: the tables for playing against the computer
- `cards.js`, `cards.css`: how a card is drawn
- `look.js`: the Make it yours panel (backs, faces, table, sound) and the photo credits
- `pictures.js`: picks the NASA and nature photos and writes their credits
- `my-pictures.js`: My pictures, the player's own and every photo they've chosen, kept on the device
- `ui.js`: buttons, icons, panels and saving
- `music.js`, `jazz.js`, `zen-sound.js`: the background music, made live with no sound files
- `sounds.js`: the card sounds, made the same way
- `sw.js`, `manifest.webmanifest`, `icons/`: offline support and the Home Screen app
- `tests/`: run with `node --test`
- To try it: `python3 -m http.server 8002`, then http://localhost:8002

## Design, usability and accessibility
Follow Scott's shared standard: master Notion Project Docs, Project **All projects**, Path **DESIGN-STANDARD.md** ([master page](https://app.notion.com/p/43cf3e505ea381c89983da87c3dcc117)); the Mac mirror is `~/Projects/DESIGN-STANDARD.md`. Read it before interface work, including in cloud sessions. If access is unavailable, report that limitation and apply the expectations below.

Aim for senior Apple-level interaction judgment and visual craft, informed by the relevant Human Interface Guidelines. Make core actions discoverable, adapt to real screen space and input, and treat accessibility as part of design. Games must remain fun, whimsical and lively; preserve product personality while making play clear and comfortable. Inspect rendered flows and relevant accessibility states, record evidence and remaining checks in `DESIGN.md`, and follow Scott's review process before release. Do not claim usability or accessibility conformance from code tests alone.

At project creation, fill in `DESIGN.md` with actual users, personality, key flows, device targets and acceptance criteria. Create its Notion master page before finalizing the local file. Review all Markdown and update affected docs before each handoff. Scott uses one assistant at a time.

## Workflow
1. Start from an up-to-date `main` and create a branch named for the change.
2. Make the change, update the README, CHANGELOG and docs it affects, and run the tests.
3. Commit with a clear message and open a pull request.

## Docs live in Notion
Notion is the master copy of every Markdown file in this project: README, CLAUDE.md, ROADMAP, `docs/` and any other `.md` file. Scott reads and edits them in his **Claude Projects › Project Docs** database in Notion (data source `collection://438f3e50-5ea3-81b5-bf59-000bbbfe8aa9`): one page per file, with **Project** set to **BearCat Cards** and **Path** set to the file's path in this repo.
- **Start of a session that changes this project:** bring in Scott's Notion edits first. Query Project Docs for this project and update any file whose page changed since the file's last commit.
- **New Markdown file** (a ROADMAP, a plan, notes, anything `.md`): create its Project Docs page first, then write the file to match it. A new `.md` file isn't done until its page exists, and it's never committed without one.
- **Changed Markdown file:** update its Notion page before you commit, then commit the file with the work. Never commit a doc change that isn't in Notion.
- If Notion can't be reached, tell Scott and leave the doc uncommitted until it's in Notion.
- **Keep `CHANGELOG.md` and the decision records in `docs/adr/` current.** In the same commit as the work, add a line to the CHANGELOG (under today's date, or the next version) for every change people will notice, and add a decision record, listed in `docs/adr/README.md`, for every big choice, such as a new host, dependency, data source or rule. Both go to Notion first, like every other doc. The **Changelog** check fails a pull request that changes code without touching `CHANGELOG.md`; for a change nobody will notice (a refactor, a test), add the `no changelog` label instead.
- On Scott's Mac, `~/Projects/.notion-sync/SYNC.md` has the steps and a helper that does them. In a cloud session, use the Notion connector.

## Documentation handoff

Codex and Claude follow the same Notion-first workflow for every current and future project. At project creation, register its folder and GitHub repository in the shared sync configuration and Projects table, and create a Project Docs master page for every applicable Markdown file before finalizing its Mac mirror.

Before every commit, review all applicable docs against the work: README, CLAUDE.md, AGENTS.md, ROADMAP.md, ARCHITECTURE.md, DESIGN.md, CHANGELOG.md and decision records, plus TESTING.md, a runbook and security docs where applicable. Update affected Notion masters first, then their Mac mirrors, and commit them with the work. Respect configured exclusions for private Notion-only docs and generated files.

Before handoff, follow `~/Projects/.notion-sync/SYNC.md`: query Project Docs again, resolve the sync plan, and verify the intended commit reached the GitHub branch under the project's review rules. Report Notion/Mac sync status, the branch and commit, whether its PR is merged, and any unavailable source or pending sync. A local commit or matching sync snapshot alone does not prove GitHub is current. If Notion is unavailable, leave affected doc changes uncommitted and report the blocker. This is a session workflow; no background sync is implied.

## Hosting
**This project:** Tier 0: an installable web app on GitHub Pages, served from the public repo `bearhenson/BearCat-Cards` (branch `main`, root folder), live at https://bearhenson.github.io/BearCat-Cards/ since 23 December 2026. Everything in the repo is public, and merging to `main` puts it live.

Scott's hosting strategy applies (Notion: Project Docs › Notion Claude Projects › `docs/HOSTING.md`). When this project needs something its host can't do, pick the lowest tier that works:
1. Everything happens in the browser: GitHub Pages (Tier 0).
2. API data that needs a key: fetch it ahead of time with a scheduled GitHub Action (Tier 1).
3. A key, shared data or live play at the moment someone uses it: add a Cloudflare Worker (Tier 2).
4. Accounts, payments or a business: plan it with Scott first (Tier 3).
5. A desktop app: an installable web app first; otherwise Swift (Mac) or Tauri (Mac and Windows), shipped on GitHub Releases and signed before it goes beyond Scott.

Keep the "This project" line current when the host changes.
