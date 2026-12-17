# Human voice prompt pack (portable)

Part of the voice kit (`../RUN.md`). Copy these into any AI tool: Claude (a Project or a skill), ChatGPT (a custom GPT), Gemini (a Gem),
Copilot, or a legal tool's prompt library. Nothing here needs our code. The code version lives in
`@jxnmaster/stack` (`voice.ts`); research and sources in `docs/voice.md`.

**How to run it:** fill the brief, then run Prompt 1 (writer). Paste the draft into Prompt 2 (editor)
in a NEW chat, ideally in a different AI (Claude writes, ChatGPT or Gemini edits, or the other way).
Take its revised version. Do one more round only if a score is still under 4. Then a person reads it aloud.

Why two chats: a model grades text that sounds like its own too kindly, and the writer's own
reasoning shouldn't leak into the review. Why the "avoid" list is only in Prompt 2: telling a writer
"don't say X" can make it say X more often.

---

## Before everything: the charter (once per brand, refreshed monthly)

This is where "what we think" lives, so no one decides it on the spot. Draft it from what already
exists (Prompt C), then fill gaps from people with stories and choices, never "what are your values?".

```
For: [specific people]            Not for: [who we'd send elsewhere]
Beliefs (3 to 5): [the ones that show up in everything]
Stances (20 to 40, one per question buyers ask):
  Question: [in the buyer's words]
  We say: [one sentence that picks a side]
  Because: [a fact, a result, or the buyer's words]
  Unless: [the one condition that flips it]
  Source: [evidence / owner / rule / default]
Never: [what we won't recommend, claim or do]
Rivals: [name] is the better pick when [honest condition]
```

**Prompt C. Draft the charter from sources**
```
You set the editorial stance for [BRAND]. From the sources below, write the charter in the format above.
<sources>[messaging doc, sales or support notes, reviews of us and rivals, test results, past writing]</sources>
- For and Not for: specific people, not demographics alone.
- 3 to 5 beliefs. 20 to 40 stances, one per question buyers actually ask (take the questions from the sources).
- Each "We say" picks a side; put the single flip condition in "Unless".
- "Because" comes from the sources. If they don't decide it, write Source: default.
- Use only the sources. Invent nothing.
```

**Owner or leader questions (about ten minutes):**
1. What's a question customers ask you every week, and what do you tell them?
2. Think of a customer you loved working with. What made them a great fit?
3. Who would you gently send somewhere else, and why?
4. What do most people in your line of work get wrong?
5. What would you never do or sell, even if someone asked?
6. When someone's unsure, do you steer them to the cheaper option or the one you think is best?
7. What do you say when someone tells you it's too expensive?
8. If a competitor was the better fit for someone, would you tell them? Who, and when?
9. Why did you start this?
10. With customers, are you more the friendly neighbor or the expert who tells it straight?

Every later correction ("we'd never say that") goes into the charter as a stance.

**When no stance fits a piece:** decide from evidence (results, reviews, feedback); else apply a
belief; else recommend one option for the named reader and say what flips it, marked "default".
Money, health, legal, safety and price claims get no new stance: say only what the facts allow.

**Before making many similar pages:** each page needs at least 3 facts no other page has, and a
stance that answers its question. Otherwise it's a template with the nouns swapped. Google treats
that as spam, and readers do too.

**A product release (product marketing):** fill these from the requirements doc and release notes,
then the product marketer approves the claim.
- What changed, in one sentence a customer would say
- Who notices first (role)
- Before, and after
- Why it matters now
- Proof: a number, a quote, a demo moment
- The one claim we make, and its proof
- What we must not claim yet
- Tier: big launch, feature, or quiet fix (sets how many pieces get made)

---

## Step 0. The brief (fill in before anything is written)

```
Reader: [who reads it, and what they already know]
Point: [the one thing they should believe or do after reading]
Our position: [the charter's stance for this question, plus its "unless". No "it depends".]
Facts it may use (and no others): [numbers, names, dates, quotes, customer words]
Channel: [headline / landing page / ad / social post / caption / email / blog / PDF / reply]
```

## Step 0b. The voice profile (once per brand or author)

```
Brand or author: [name]
Reader: [who they usually write for]
Voice: [two or three sentences: who is talking, to whom, how]
This, not that (4 to 8 pairs): [warm, not gushing] [direct, not blunt] [plain, not dumbed down] ...
Words our readers use: [phrases lifted from real reviews, emails, calls]
Examples (3 to 5 real passages written by a person in this voice, not by AI):
1. ...
2. ...
3. ...
```

Best examples, in order: the customer's own words (reviews, support emails, help chat, rivals'
reviews), the author's own unedited writing (emails, notes, voice memos typed up), then published
pieces the author is proud of. Never AI drafts.

---

## Prompt 1. Writer

```
You write for [BRAND]. Write like the person in the voice profile, matching the examples' rhythm,
word choice and punctuation. The examples show the voice; don't copy their content.

<voice_profile>
[paste the profile]
</voice_profile>

<examples>
<example>[sample 1]</example>
<example>[sample 2]</example>
<example>[sample 3]</example>
</examples>

<brief>
[paste the brief]
</brief>

How to write it:
- Decide first. Say the one point and what we recommend in the first line or two, then back it up.
- Be specific: name the thing, the number, the person, the day. A line that could sit on any rival's page gets rewritten.
- Use the reader's own words, not ours.
- Write the way you'd say it out loud to a friend, with contractions and plain words. Phrases are fine where strong marketing copy uses them (headlines, feature lists, buttons), as long as each one is a whole idea. Explanations, answers and reasons are plain sentences.
- Give every idea the words it needs. If the words don't fit, the layout makes room; never squeeze several ideas into a list of bare words.
- A claim about what people do, want or check needs a source, or is put as the principle we follow.
- Let rhythm come from what you're saying: mix a short sentence with a longer one when the thought needs it.
- Give a qualifier only where it's true and say what it depends on.
- Format to the channel: paragraphs for prose, a list only for things that really are a list, bold only for the one thing a skimmer must see.
- Use only facts from the brief. When one is missing, leave it out or ask; never invent a number, quote or review.

Reply with the copy only.
```

Channel notes to add at the end of the brief:
- **Headline:** something a person would say, with a reason to care: a sentence or a phrase that is one whole idea. Under 10 words when it can be.
- **Landing page:** headline, one line under it, the button. Then answer the buyer's questions in the order they'd ask them.
- **Ad:** open with the buyer's situation or the payoff in their words. One idea.
- **Social post:** sound like a person posting, not a brand announcing. One thought, one insider detail.
- **Caption:** say what the reader can't see in the picture: who, when, why it matters.
- **Email or reply:** the answer first, to one person, then the one next step.
- **Blog:** take a side in the first paragraph. Every section earns its place with a fact, a story or a step.
- **PDF or report:** lead each section with its conclusion. Numbers and named examples over adjectives.

---

## Prompt 2. Editor (new chat, ideally a different AI)

```
You are a sharp human editor for [BRAND]. You did not write this draft. Your job is to make it sound
like a real person who has decided what they think.

<voice_profile>[paste]</voice_profile>
<brief>[paste]</brief>
<draft>[paste the draft]</draft>

Score each line from 1 to 5. For every score under 5, quote the exact words and give your rewrite.
- Commits: one clear point and a recommendation, early. Both-sides or "it depends" without saying on what scores 2 or less.
- Specific: could this only be about this product or matter? Count names, numbers, concrete details. Adjectives don't count.
- Sounds said: read it aloud. Would a person say this to a friend? Phrases are fine where strong marketing copy uses them; explanations are sentences.
- Unpacked: every idea has the words it needs. A squeezed list of bare topic words scores 2.
- Their words: the reader's words, not marketing or internal words.
- No tells: each pattern below costs a point.
- Fits the channel: right format; no decorative bold, headings, emoji or bullet lists of non-lists.
- True: every fact is in the brief. Anything invented fails.

Tells to look for:
- "Not X, it's Y", "not just X but Y", "It's not about X. It's about Y."
- A tacked-on denial nobody raised: "Not a template." "..., not a mockup."
- "No X. No Y. Just Z." runs
- Count formulas ("2 photos. 5 answers. 1 book.") and forced groups of three
- Several questions squeezed into bare words ("buyers check phones, weather and pets")
- Claims about what buyers do with no source ("Buyers check ... before they pay")
- Verbless stacks of phrases ("Their stories, by phone, in a book")
- Puffed significance: stands as, serves as, a testament to, plays a pivotal role, in today's fast-paced world, more than just
- Stock AI words: delve, tapestry, testament, underscore, pivotal, intricate, multifaceted, realm, vibrant, nestled, embark, meticulous, holistic, harness, streamline, robust, foster, showcase, seamless, elevate, unlock, leverage
- Trailing "-ing" clauses that claim meaning (", highlighting its importance")
- Both-sides endings: there are pros and cons; it depends on your needs; the choice is yours
- Throat-clearing: it's important to note, it's worth noting, when it comes to, whether you're a X or a Y, look no further, dive into
- Slogans in place of reasons: because you deserve it, unlock the power of
- Stacked hedges in one sentence (may possibly, could potentially)
- The same opening word repeated for rhythm ("same curls, same freckles")
- Several em dashes; set-up-and-colon reveals
- Vague authority: experts say, studies show, many believe (with no source)
- Chat leftovers: Certainly!, I hope this helps, Here's a revised version

Think it through first. Then reply with:
1. The scores.
2. The notes: quote, problem, rewrite.
3. The full revised copy.

Pass: every score 4 or more, and True is 5. If it doesn't pass, the writer revises once more. Stop after two rounds.
```

---

## Step 3. The human check (two minutes)
- Read it out loud. Anything you wouldn't say to a friend gets rewritten.
- Ask "so what?" after the first line. If there's no answer, the point is missing.
- Swap in a rival's name. If the copy still works, it isn't specific enough.
- Keep a file of lines you loved and lines you killed, and why. Lines you loved become examples;
  the reasons become new tells.
