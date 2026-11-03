# Voice kit

Makes an organization's writing sound like a person who has decided what they think. It builds the
writing system (brand voice, tone by channel, personas, a training voice, an editorial charter, the
claims list) and keeps it learning from "I don't like this". Works with any AI tool that can read
files.

**To run it:** point your AI at this repo and say:
"Read RUN.md in https://github.com/JXNmaster/voice-kit and run it with the profile at <path>."
It re-reads `RUN.md` every run, so an update here changes the next run.

| Path | What it is |
| :- | :- |
| `RUN.md` | The steps. The only entry file. |
| `LAYERS.md` | Layers (org, department, brand, persona, channel, user) and how feedback lands on them |
| `profiles/example.md` | Copy it into your own repo and fill it in. Filled-in profiles never live here. |
| `pack/` | The method: prompts, rubric, AI tells, charter template, legal-writing changes |
| `scripts/` | Public-site pull (sitemap, robots.txt) and Docebo catalog pull (Node 18+, no installs) |
| `engine/` | The same rules as code: checks, merge, feedback, store, interview (TypeScript source and plain JS in `engine/dist`, no dependencies) |
| `scripts/check.mjs` | Code's read of a draft: AI tells and claims not on your list (`node scripts/check.mjs draft.md --claims claims.json`) |
| `VERSION`, `CHANGELOG.md` | Every change bumps the version and says which steps to redo |

## What lives where
- **Here:** the generic method and engine only. No brand material, no company material, no secrets.
- **In each organization's repo:** its profile, sources, the voices and charter built from them,
  claims, and the feedback log. They point at this repo (latest, or a pinned tag).
- **Business Tester and Magic Wand** use the engine as `@jxnmaster/stack` (business-tester
  `packages/stack`), kept identical to `engine/` (see CLAUDE.md).
