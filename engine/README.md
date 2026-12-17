# Engine

The kit's rules as code. `src/` is TypeScript; `dist/` is the same as plain JavaScript that Node 18+
runs with no install (`import { voiceProblems } from "./engine/dist/voice.js"`). No dependencies. The same code ships as `@jxnmaster/stack` (the version in
`STACK_VERSION`).

| File | What it does |
| :- | :- |
| `voice.ts` | The brief, voice profile, writer and editor prompts, AI-tell checks (`voiceProblems`), the 8-line rubric (with "Unpacked") |
| `stance.ts` | The charter: beliefs and stances, `stanceFor`, the gap ladder, the programmatic-page gate, owner questions, release intake |
| `claims.ts` | `claimProblems`: any number, price, ranking, promise or certification not on the claims list |
| `learn.ts` | Layers and merging (stricter wins), reading feedback into small changes |
| `voice-store.ts` | Versions, undo, held changes, promotion; tables in `sql/voice.sql`, on a database you pass in |
| `voice-interview.ts` | The step-by-step voice interview |
| `codex.ts` | The copy codex: dated lines from leading sites by context (hero, feature, FAQ, CTA, reason, email, report) that the writer models on, never copies |
