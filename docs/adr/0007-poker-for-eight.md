# 0007. Poker is no-limit Texas Hold'em for two to eight

Date: 2026-12-26 · Status: Accepted

## Context

Scott asked for poker with up to eight players. That could mean many kinds of poker, played against the computer or with other people.

## Decision

Play no-limit Texas Hold'em, the best-known kind. The table has 2–8 seats. The people sit first, sharing one device, and the computer plays the rest. With more than one person, hands stay hidden behind the same named handoff as Cribbage (decision 0006). It opens with one person and three computer players until changed.

House rules:

- Everyone starts with 1,000 chips, and the smallest chip is 10. Chips are only for fun, with no way to buy any.
- The blinds start at 10 and 20 and go up every 5 hands, or every 10 for a longer game.
- A player with no chips is out. The game ends when one player has every chip, or when no person has any left.
- A raise goes up by at least as much as the last one. A smaller all-in doesn't let players who have already acted raise again.
- Players who are all in can win only as much from each player as they put in, so there can be side pots. The odd chip goes to the first winner after the dealer.
- Once nobody can bet any more, everyone's cards are turned up.

The computer plays fairly, as in decision 0005. It estimates its chances from its own cards, the shared cards and the betting. Each seat has its own style, looser or bolder, and sometimes bluffs. Hints use the same thinking without the bluffs.

## Consequences

- No server or network play: people on different devices can't play together. That would need a Cloudflare Worker (Tier 2 of the hosting strategy).
- The handoff moved into the part of `versus.js` every game shares, so a change there reaches Cribbage and Poker.
- The computer's chances assume the others could hold anything, with an allowance for bets. It's a friendly opponent, not an expert.
- Leaving the table ends the game.
