# 0003. The background music is copied from Rattle and Pale Blue · Web

Date: 2026-12-23 · Status: Accepted

## Context
Scott wants jazzy, zen background music that mixes what Rattle and Pale Blue have. Both make their sound live in the browser, with no sound files, and both are Scott's own code. This project has no packages to share code with.

## Decision
We copied Rattle's jazz (`src/ui/music.js`, here `jazz.js`) and Pale Blue · Web's Zen sounds (`zen-sound.js`, unchanged). A small new file, `music.js`, layers them into five named mixes and plays the jazz a little slower than Rattle does. Music is off until the player chooses one.

## Consequences
- Nothing to download or license, and the music works offline.
- Any later game here can use the same music.
- A fix to the sound in Rattle or Pale Blue · Web has to be copied here by hand.
- The Zen sounds were written for a secure page (https or localhost). On a plain http page, `music.js` runs the same file an older way that browsers still support, so every mix plays there too.
