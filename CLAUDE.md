# voice-kit: CLAUDE.md

The generic voice engine and method, shared by every organization and tool that uses it. Read
README.md first.

## Rules
- **Nothing specific to one organization goes in this repo:** no brand voices, personas, charters,
  claims, customer or employee words, internal docs, or secrets. Those live in that organization's
  own repo, which points here. A filled-in profile is never committed here.
- **Every change bumps `VERSION`** (patch for fixes, minor for new steps or rules, major when a run
  must redo earlier output) **and adds a `CHANGELOG.md` entry** that says which steps to redo.
- **`engine/` and `@jxnmaster/stack` stay identical.** The engine files are a copy of business-tester
  `packages/stack/src/{voice,stance,claims,learn,voice-store,voice-interview,codex,review}.ts` and
  `packages/stack/sql/voice.sql`. A change made here goes into business-tester in the same session
  (with that package's version bump), and the reverse. `engine/STACK_VERSION` says which stack
  version this copy matches. After changing `engine/src`, rebuild `engine/dist` (plain JS that Node runs
  with no install): `npx -p typescript tsc --strict --target es2022 --module nodenext --moduleResolution nodenext --outDir engine/dist engine/src/*.ts`.
- `RUN.md`, `LAYERS.md` and `engine/` describe the same rules. Change them together.
- Keep the voice rules this kit teaches in our own words here too: decide first, specific, the
  reader's words, no em dashes.
