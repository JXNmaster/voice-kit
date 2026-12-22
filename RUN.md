# Voice kit: RUN.md (the one entry file)

Kit version: see `VERSION`. Home: https://github.com/JXNmaster/voice-kit (public). **Before every
run, fetch the latest copy (`git pull`, or clone it fresh) and re-read this file.** To stay on a
version, check out the commit that set it (`git log -- VERSION`). If `VERSION` changed since the last run (it's recorded in
`<workspace>/kit-version.txt`), read `CHANGELOG.md` and redo the steps it names.

You're building or updating a writing system for one organization: a brand voice, tone by channel,
a note per persona, a training voice, and an editorial charter. Every writing tool the
organization uses will read them. Work through every step without stopping. Stop only when you
lack access to something, and say exactly what. Put questions in `<workspace>/open-questions.md`
instead of waiting on them.

## Inputs
- **The profile** you were pointed at (copy `profiles/example.md` to start). It names the
  organization, the workspace folder, the departments, and where each source lives.
- **The method:** `pack/prompt-pack.md` (brief, voice profile, charter template = Prompt C, writer
  and editor prompts, the tells list, the 8-line rubric, the copy codex, owner questions, release intake). For legal
  writing or ndMAX, also read `pack/legal-writing.md`.
- **Scripts (Node 18+, no installs):** `scripts/check.mjs` (AI tells and unlisted claims in a draft), `scripts/pull-site.mjs` (public site through its sitemap,
  follows robots.txt, one page a second) and `scripts/pull-docebo.mjs` (Docebo course catalog, course
  fields only).

## Rules
- The organization's material stays in its workspace. Never copy it into this kit or its repo.
- Learning platforms, CRMs, call tools: content only. Never pull people's records, results or scores.
- Evidence can be quoted, but no customer or employee names appear in any output.
- Invent nothing. Every stance, statistic and claim cites its source file, or is marked `default`
  and added to the open questions.
- Legal's "don't claim" list, defined terms and approved statistics stay exactly as written.

## Steps (each writes into `<workspace>/out/`)
1. **Pull and list the sources** in `inventory.md`: what, where, date, file count, human-written or
   AI-assisted. Pull every source the profile names. Follow any harness or schema it points to for
   more.
2. **Shortlist examples** (`exemplars.md`): the 5 strongest and 5 weakest pieces per channel, scored
   on the rubric, the weak ones with their tells quoted. Mark it "to confirm". Never treat the whole
   site as the voice.
3. **Voice profiles** (`voice/`): `brand.md`, `channels.md`, `training.md`, `personas/<name>.md`,
   and `departments/<name>.md` when a department's tone differs (it inherits everything else). Also
   write each as a layer file in `voice/layers/<scope>-<name>.json`, shaped as `LAYERS.md` says, so
   any tool can load and merge them the same way.
4. **Charter** (`charter.md`): Prompt C over the evidence, with 3 to 5 beliefs and 20 to 40 stances.
   Each stance cites its source or is marked `default`. Beliefs go at the top, to confirm.
5. **Claims** (`claims.md` and `claims.json`): approved claims and statistics with sources and dates,
   the "don't claim" lines, and terms never to change. `claims.json` is
   `{"approved":[{"id","text","match":[],"source","expires"}],"never":[]}`: a checker blocks any
   number, promise, ranking or certification in a draft that isn't on it.
6. **Tool setup** (`apps/`): ready-to-paste instructions for "Draft in our voice", "Edit for voice"
   (on a different model where one is offered) and "Release brief", plus a one-page guide for writers.
7. **Prove it** (`proof/`): rewrite 10 recent real pieces. Save the old and new versions and both
   rubric scores, plus a blind A/B sheet for the owners to judge.
7b. **Set up the review for anything that publishes without a person reading it** (`engine/src/review.ts`):
   two judges from two model families that are not the writer's, each scoring the anchored criteria in
   `JUDGE_RUBRIC` from 1 to 4 with reasons first (`judgePrompt`); code decides (`judgeVerdict`: a criterion
   both judges score under 3, any score of 1, a missing answer or one family only holds the piece; one judge's
   lone 2 goes back to the writer as a note). Every run also gives each judge one of the planted
   bad drafts (`PLANTED`); a judge that passes it voids the run (`canaryOk`). A rewrite may not add a number,
   name or quote (`claimsDrift`). Store a hash of the reviewed words (`contentHash`) so a changed page has no
   pass. Calibrate the judges on a handful of labelled drafts before trusting them, and again when a model changes.
8. **Apply feedback** (every run after the first): read each new note in `<workspace>/feedback/`
   ("I don't like this", with the piece and who said it). Sort it into one kind: word, tone,
   structure, example, stance or claim. Make that one change at the narrowest layer (the person who
   said it, then persona, department, brand), in both the `.md` and the layer `.json`. Log it in
   `out/changes.md`: number, date, note, layer, kind, before, after, new version. Re-score the proof
   set, and undo the change if any score drops. When 3 or more people make the same change, move it
   up one layer. Claims and anything about money, legal or safety go to open questions for the
   owner; never change those on one note. The rules match `LAYERS.md` exactly.

When done, write `out/README.md` (what changed, counts, top open questions, what owners must
confirm), record the kit version in `kit-version.txt`, and say it's ready.
