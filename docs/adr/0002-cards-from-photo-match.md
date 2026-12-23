# 0002. Solitaire and the picture picking are copied from Photo Match

Date: 2026-12-23 · Status: Accepted

## Context
Scott wants a home for many card games, starting with the Klondike built for Photo Match, with a standard deck and the same NASA and Zen pictures. Photo Match's solitaire was written to stand alone so another project could copy it (its decision 0003). Neither project has a build step or packages to share code with.

## Decision
We copied `solitaire-engine.js`, `solitaire.js` and `solitaire.css`, and moved Photo Match's picture picking into its own file, `pictures.js`, so any game here can use it. The table gained a standard deck: `Solitaire.open()` with no photos plays with one. NASA and Zen pictures still come from Pale Blue · Web's photo list, with no keys and no API calls. The kings, queens and jacks are drawn in code, so no outside artwork or licence is involved.

## Consequences
- The first version works like the one Scott already likes, and Photo Match didn't have to change.
- A fix to the solitaire or the picture picking in one project has to be copied to the other by hand. `solitaire-engine.js` is the same file in both.
- Pale Blue · Web's photo list now feeds Photo Match and BearCat Cards as well as its own site, so a change to its format has to be made in all three.
