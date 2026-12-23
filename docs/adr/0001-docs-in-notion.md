# 0001. Docs mastered in Notion, with the standard set kept current

Date: 2026-12-23 · Status: Accepted

## Context
Scott reads and edits every project's docs in Notion, and Claude sessions need to know how a project works and why without reading all the code.

## Decision
Every Markdown file is mastered in Notion (Claude Projects › Project Docs) and kept in step with the repo. The project keeps README, CLAUDE.md, ARCHITECTURE.md, CHANGELOG.md and these decision records current, and a check on pull requests flags code changes without a CHANGELOG line.

## Consequences
- Scott can read and edit any doc in Notion, and new sessions start with the full picture.
- Every doc change goes to Notion before it's committed, and most code changes add a CHANGELOG line.
