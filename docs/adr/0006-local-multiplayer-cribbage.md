# 0006. Local multiplayer cribbage

Date: 2026-12-26 · Status: Accepted · Released 2026-12-26.

## Context

Scott asked for up to four cribbage players with any mix of humans and computers. The original rules and table assumed one human against Binx.

## Decision

Use standard two-player cribbage, three-player individual scoring, and four-player partnerships in alternating seats (1 + 3 versus 2 + 4). Two players receive six cards and discard two each. Three or four players receive five and discard one each; three-player games add one unseen deck card to the crib. Keep four cards per hand, clockwise turn and counting order after the dealer, immediate wins, and the existing 61/121 targets.

Humans share one device. Each seat can be human or computer, including all-human or all-computer tables. Hide every private hand and clear hints between humans; require a named reveal action before the next human can act. Save only the seat configuration, not an unfinished game. The computer and hints use only their own cards and public information, including in partnerships.

## Consequences

- Reuse the existing engine, table, choices, sheets and board; no dependency, server or network play.
- Four-player scores and pegs belong to teams; three-player boards have three separate tracks.
- This extends decision 0005’s two-player cribbage rule; its fairness and other games’ rules remain in force.
- Pass-and-play relies on players handing over the device and respecting privacy. It does not protect cards from developer tools on the shared device.
- Physical-device touch accuracy and VoiceOver remain pending; Scott approved release with these review gaps recorded.
