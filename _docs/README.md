# GroceryBuddy Docs

Mirror of the GroceryBuddy planning notes that live in Derek's Obsidian vault at `~/Documents/Obsidian Vault/Projects/GroceryBuddy/`. Kept in the repo so anyone reading the code without Obsidian access has the same context.

## Index

- **[overview.md](./overview.md)** -- project index, vision, pages built
- **[current-state.md](./current-state.md)** -- what's actually built and verified working
- **[scraping-plan.md](./scraping-plan.md)** -- backend architecture and data strategy
- **[intelligence-roadmap.md](./intelligence-roadmap.md)** -- making the app feel like magic (3-layer UX)
- **[feature-backlog.md](./feature-backlog.md)** -- everything still to build
- **[open-questions.md](./open-questions.md)** -- decisions still to make

## Keeping these in sync

Obsidian is the source of truth. These files are copies. When a feature ships or a decision changes:

1. Update the Obsidian note first (it has backlinks, tags, and richer structure)
2. Copy the relevant note(s) into `_docs/` with the filename mapping above
3. Strip Obsidian-specific syntax when copying:
   - `[[Note Name]]` wiki-links become `[note-name.md](./note-name.md)`
   - Remove the YAML frontmatter (Obsidian metadata)

There's a `update-docs` skill that automates this -- run it from Claude Code after landing a feature.
