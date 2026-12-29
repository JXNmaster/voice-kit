# Changelog

## 1.7.1 (2026-12-29)
The `ai_words` tell in `engine/src/voice.ts` flags "harness" only as the verb ("harness the power of"). The
thing (a dog harness, a climbing harness) is no longer a tell. Engine matches stack 1.21.1. Redo: nothing.

## 1.7.0 (2026-12-22)
The panel's pass rule: `judgeVerdict` in `engine/src/review.ts` now holds a piece on a criterion only when both
judges score it under 3, or either scores it 1 (`HOLD_AGREE`). One judge's lone 2 comes back in `low` as a note
for the writer; `holding` lists what held. Reason: one judge, run twice on unchanged pages, moved its 2s between
criteria while the other passed them, so a lone 2 measured the judge. Eight deliberately flawed drafts all still
held with both judges agreeing. Engine matches stack 1.21.0. Redo: nothing published; a piece held on one
judge's lone 2 can be reviewed again.

## 1.6.0 (2026-12-22)
Opinions from decisions: `engine/src/stance.ts` gains `decisionOpinionPrompt` and `parseDecisionOpinions`.
The owner never has to write their opinions out. Each answered decision (the option they picked and anything
they said with it) is read once, and an opinion is kept only when it quotes those words exactly. The same view
decided again becomes firm; a bare tap is only a leaning and never overturns a view the owner put in words.
Engine matches stack 1.20.0. Nothing to redo: new decisions feed the catalog from here on.

## 1.5.0 (2026-12-22)
The review nothing skips: `engine/src/review.ts` holds a panel of two judges from model families other than
the writer's, six anchored criteria scored 1 to 4, a planted bad draft in every run, a fail-closed verdict in
code, `claimsDrift` (a rewrite may not add facts) and `contentHash` (a receipt for the exact words). New tells
from 2026 research (Wikipedia's "Signs of AI writing", Russell et al. ACL 2025): interpretive hedges ("should
be seen as"), false exclusives ("what most people miss"), formula endings ("despite these challenges"), stock
example names ("Meet Sarah, a..."), chatbot citation leftovers; and, counted only in pairs, "rather than",
adverbs like "quietly" and "fundamentally", vague "associated with", media name-drops. Engine matches stack
1.19.0. Also from a second research pass the same day: two more paired tells, a comment tacked on as an
"-ing" clause (", making it easier to...") and "this matters because"; and a claim with `about: "<company>"`
must cite that company's own page and expire within 45 days (`rivalClaimErrors`). **Redo:** run `scripts/check.mjs` on live copy for the new tells; a headless pipeline adds step 7b.

## 1.4.0 (2026-12-16)
The copy codex: `engine/src/codex.ts` holds dated lines from leading sites by context (hero, feature,
FAQ, CTA, reason, email, report), and the writer prompt shows a few for the channel to model on, never
copy. Phrases are fine where strong marketing copy uses them; explanations stay sentences. Clarity beats
fitting a space. New tells: several ideas squeezed into bare words, claims about what buyers do with no
source, count formulas. The rubric gains "Unpacked" (8 lines). Engine matches stack 1.18.0 (also brings
the stance and store changes since 1.9.1). **Redo:** run `scripts/check.mjs` on live copy for the new tells;
editors using the pack add the Unpacked line.

## 1.3.0 (2026-11-03)
`scripts/check.mjs` checks a draft for AI tells and unlisted claims with no AI and no install.
`engine/dist` is the engine as plain JavaScript. Engine matches stack 1.9.1: curly apostrophes no
longer hide a tell. **Redo:** nothing.

## 1.2.0 (2026-11-03)
The kit has its own public repo (github.com/JXNmaster/voice-kit), shared by every organization.
`engine/` carries the rules as code (matches `@jxnmaster/stack` 1.9.0). `pack/ndmax-and-legal.md`
is now `pack/legal-writing.md`. **Redo:** nothing; update any profile that names the old pack file.

## 1.1.0 (2026-11-01)
Layers and learning, matching `@jxnmaster/stack` 1.5.0: `LAYERS.md` (the layer file, merge rules,
how feedback is sorted and where it lands). Step 3 also writes layer `.json` files, step 5 writes
`claims.json`, and step 8 logs numbered versions and moves a change up once 3 people make it.
**Redo:** steps 3, 5 and 8 (write the `.json` files next to the `.md` ones).

## 1.0.0 (2026-11-01)
First versioned kit: the RUN.md entry file, profiles, the method pack, the site and Docebo pull
scripts, and step 8 (apply feedback notes at the narrowest layer, with a log and undo).
