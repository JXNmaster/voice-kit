# Changelog

## 1.4.1 (2026-11-29)
`charterWith` replaces a brand's stance only when the opinion is about the same question: each one's
match words must hit the other's topic. One shared loose word ("how much", "ai") had dropped tested
stances once a catalog grew large. Engine matches stack 1.13.1. **Redo:** nothing.

## 1.4.0 (2026-11-28)
The opinion catalog: a stance can carry `tags`, `strength` and `said` (the person's own words, quoted
exactly). `charterWith` lays a person's opinions over a brand's charter (theirs win on the same
question), `opinionCatalog` groups them by topic, and `opinionMinePrompt` + `parseMinedOpinions` find
opinions in what someone wrote, keeping only those with a verbatim quote. `ownWordsOnly` cuts quoted
replies and forwards first, and a stance's `because` is never the quote itself. Engine matches stack 1.13.0.
**Redo:** nothing; add opinions to a charter when you have the person's own words.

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
