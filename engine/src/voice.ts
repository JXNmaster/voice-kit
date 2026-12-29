// Human voice (Ben, 2026-11-01): "when you try to draft content ... using Claude, it gets really
// equivocal ... it often doesn't seem human." Research and sources: business-tester docs/voice.md.
//
// What the research says, in one breath: AI copy reads as AI because of (1) no decision behind it
// (hedged, both-sides), (2) nothing specific in it (no names, numbers, customer words), and (3) a
// small set of stock patterns that people who use AI a lot spot at once (vocabulary, "not X, it's
// Y", forced threes, staccato fragments). Examples help but don't close the gap; a second reviewer
// helps most on its first pass; a banned list belongs in the CHECKER, not the writer's prompt
// (naming a phrase to a model makes it likelier to use it).
//
// So the system is: decide first (a brief), write from a voice profile and real examples with
// positive instructions, check with code (`voiceProblems`), review with a fresh model against
// `VOICE_RUBRIC`, revise once, and let Ben's taste become lessons and examples.

import { codexBlock } from "./codex.js";

// ---- The brief: decide before writing. Equivocal copy is a missing decision, not a style problem.
export type VoiceBrief = {
  reader: string; // who reads it and what they already know ("adult kids, 35 to 60, buying a gift for a parent")
  point: string; // the one thing they should believe or do after reading
  position: string; // what we recommend or claim, in one sentence, with no "it depends"
  proof: string[]; // facts, numbers, names, customer words the copy may use (and nothing else)
  channel: Channel;
};

export type Channel = "headline" | "page" | "ad" | "social" | "caption" | "email" | "blog" | "pdf" | "reply";

// ---- The voice profile: one per brand. Voice stays the same; tone moves with the channel.
export type VoiceProfile = {
  brand: string;
  reader: string;
  voice: string; // two or three sentences: who is talking, to whom, how
  pairs: { is: string; isNot: string }[]; // "warm, not gushing"; 4 to 8 pairs
  samples: string[]; // 3 to 5 real human-written lines or passages in this voice (customer words count)
  say: string[]; // words and phrases this brand and its buyers actually use
  allow?: string[]; // tell keys this voice uses on purpose (only "em_dash" today: Ben, 2026-11-03, "never use them unless people explicitly tell you to")
};

// What the writer is told: positive instructions only (say what to do, not what to avoid).
export const HUMAN_RULES: readonly string[] = [
  "Decide first. Say the one point and what we recommend in the first line or two, then back it up.",
  "Be specific: name the thing, the number, the person, the day. A line that could sit on any rival's page gets rewritten.",
  "Use the reader's own words (reviews, support emails, the help chat), not ours.",
  "Write the way you'd say it out loud to a friend: contractions, plain words. Headlines, feature lists and buttons may be phrases, as strong marketing pages use them; each phrase is one whole idea a reader gets at once. Explanations, answers and reasons are plain sentences.",
  "Give every idea the words it needs. When a line names several things, write each one out the way the reader would ask or say it. Clarity beats fitting a space: if the words don't fit, the layout makes room; never squeeze the words.",
  "When you say what people do, want or check, say how we know (a named source, or our own numbers), or put it as the principle we follow (\"answer the questions people ask, so they don't leave the page to look\").",
  "Let rhythm come from what you're saying: mix a short sentence with a longer one when the thought needs it.",
  "Give a qualifier only where it's true and say what it depends on (\"if your parent screens unknown numbers, tell them first\").",
  "Format to the channel: paragraphs for prose, a list only for things that really are a list, bold only for the one thing a skimmer must see.",
  "Use only facts from the brief. When one is missing, leave it out or ask; never invent a number, quote or review.",
];
// Said only when the voice hasn't asked for em dashes (positive wording: naming the mark would invite it).
export const PUNCTUATION_RULE = "Punctuate with commas, periods and parentheses; join two thoughts with a comma or make them two sentences.";

// Channel notes (tone shifts, voice stays).
export const CHANNEL_NOTES: Record<Channel, string> = {
  headline: "A line a person would say: a short sentence, or a phrase that names the thing and the payoff. Under 10 words when it can be, never by squeezing several ideas into one.",
  page: "Headline, one line under it, the button. Then answer the buyer's questions in the order they'd ask them.",
  ad: "Open with the buyer's situation or the payoff in their words. One idea. No price.",
  social: "Sound like a person posting, not a brand announcing. One thought, a detail only an insider would know.",
  caption: "Say what's in the picture that the reader can't see: the who, the when, the why it matters.",
  email: "Answer first. Write to one person. Sign as a person or the team.",
  blog: "Take a side in the first paragraph. Every section earns its place with a fact, a story or a step.",
  pdf: "Lead each section with its conclusion. Numbers and named examples over adjectives.",
  reply: "The answer first, in the customer's words, then the one next step.",
};

// ---- The tells: checked by code after drafting. Never pasted into the writer's prompt.
// unless: a pattern that clears the finding when it shows up in the same sentence as the match (a named source).
export type Tell = { key: string; pattern: RegExp; strength: "strong" | "weak" | "fail"; why: string; fix: string; unless?: RegExp };

// Who a claim about behaviour is about, and what it says they do (Ben, 2026-12-16: never claim what buyers do
// without research behind it). "check out" and "check in" are actions on a page, not claims.
const WHO = "(?:buyers|shoppers|visitors|customers|users|readers|parents|owners|people|most (?:people|buyers|shoppers|visitors|customers|users)|nobody|no one)";
const DOES = "(?:check(?!\\s*(?:out|in)\\b)s?|look (?:for|at)|want|expect|care about|compare|prefer|scan|skim|ignore|trust|distrust|hate|love|decide|judge|bounce|leave|abandon|read|scroll)";
const SOURCE_CUE = /https?:\/\/|\baccording to\b|\bfound\b|\bour (?:own )?(?:tests?|data|numbers|survey)\b|\bin our (?:tests|chat|survey)\b|\bstud(?:y|ies)\b|\bsurvey(?:ed)?\b|\bresearch (?:by|from)\b|\d+(?:\.\d+)?%|\(source|\bBaymard\b|\bNielsen\b|\bNN\/g\b|\bsaid\b|\btold us\b/i;
// Verbs that introduce a list of topics a reader is said to check or ask about.
const MULLS = "(?:check(?:s|ing)?|weigh(?:s|ing)?|consider(?:s|ing)?|compare(?:s|ing)?|research(?:es|ing)?|(?:ask|asks|asking|worry|worries|wonder|wonders|think|thinks|care|cares) about|look(?:s|ing)? (?:at|for)|questions? (?:about|on|like))";

const AI_WORDS = [
  "delve", "delves", "delving", "tapestry", "testament", "underscore", "underscores", "pivotal", "intricate", "multifaceted",
  "realm", "vibrant", "bustling", "nestled", "embark", "meticulous", "meticulously", "holistic", "paradigm",
  // "harness" only as the verb ("harness the power of"): a dog harness is a thing, not a tell (2026-12-29).
  "harness(?:ing|ed|es)?\\s+(?:the|your|our|its|their|ai|data|technology)",
  "streamline", "streamlined", "robust", "foster", "fosters", "showcase", "showcasing", "enduring", "boasts", "elevates",
  "ever-evolving", "unparalleled", "effortlessly", "elevated",
  // Wikipedia's "Signs of AI writing" vocabulary by era and the PubMed excess-word studies (docs/voice.md, 2026-11-03).
  "bolstered", "garner", "garnered", "interplay", "commendable", "myriad", "plethora", "resonate", "resonates", "empower",
  "empowers", "empowering", "leverage", "leveraging", "renowned", "groundbreaking", "unwavering", "invaluable", "noteworthy",
];

export const TELLS: readonly Tell[] = [
  // Chat leftovers: never on a page.
  { key: "chat_leftover", strength: "fail", pattern: /\b(I hope this helps|Certainly!|Great question|As an AI\b|let me know if you|Here'?s (a|an|the|your) (revised|rewritten|draft|updated|polished)|I'?d be happy to|as of my last (knowledge|training) update|as an? (large )?language model|I (can'?t|cannot) browse)/i,
    why: "chatbot text left in the copy", fix: "Delete it." },
  // Strong: one is enough to rewrite.
  { key: "contrast_frame", strength: "strong", pattern: /\bnot (just|only|merely|simply) [^.!?]{1,50}(,|;|:|—|–| -)\s*(it'?s|but|they'?re|this is|we'?re)\b|\bnot (just|only|merely) [^.!?]{1,50}\bbut( also)?\b|\bit'?s not (about )?[^.!?]{1,40}[,;:—–]\s*it'?s\b|\b(isn'?t|aren'?t|wasn'?t) just (a|an|the)? ?[^.!?]{1,30}[,;:—–]\s*(it'?s|they'?re)\b/i,
    why: "\"not X, it's Y\" framing, the most-spotted AI pattern", fix: "Say Y plainly. Drop X unless the reader really believes it." },
  { key: "not_tag", strength: "strong", pattern: /(^|[.!?]\s+)Not (a|an|the|just|your|some)\b[^.!?:]{1,40}[.!?:]|[a-z], not (a|an) [a-z][a-z -]{1,25}[.!?](\s|$)/,
    why: "a tacked-on \"Not a ...\" denial nobody raised", fix: "State what it is with a detail that proves it." },
  { key: "no_no_just", strength: "strong", pattern: /\bno [^.!?,]{1,25}[.,]\s*no [^.!?,]{1,25}[.,]\s*(no|just|only)\b/i,
    why: "\"No X. No Y. Just Z.\" run", fix: "Say the one thing that matters in a whole sentence." },
  // Weak since 2026-12-16 (Ben: "They don't always need to be sentences"): leaders' heroes use runs of fragments
  // ("Foldable. Posable. And durable."), so a run alone is no longer a rewrite; with another tell it still is.
  { key: "staccato", strength: "weak", pattern: /(^|[.!?]\s+)([^\s.!?]+(\s[^\s.!?]+){0,2}[.!?]\s+){2}[^\s.!?]+(\s[^\s.!?]+){0,2}[.!?](\s|$)/,
    why: "three fragments in a row", fix: "Keep the run only if each fragment is a whole idea a reader gets at once; otherwise join them into one sentence." },
  // A count formula stays strong: each fragment is a number standing in for a step the reader has to imagine.
  { key: "count_formula", strength: "strong", pattern: /(^|[.!?]\s+)(\d+\+? [a-z]+[.!?]\s+){2}\d+\+? [a-z]+[.!?](\s|$)/i,
    why: "a count formula (\"2 photos. 5 answers. 1 book.\") that leaves the reader to work out what happens", fix: "Say what the buyer does and what they get, in a sentence." },
  { key: "topic_squeeze", strength: "strong", pattern: new RegExp(`\\b${MULLS} [a-z]+, [a-z]+,? (?:and|or) [a-z]+\\b`, "i"),
    why: "several ideas squeezed into a list of bare words (\"check phones, weather and pets\"), so the reader has to guess what each word stands for", fix: "Write each item out as the question or thing it is (\"whether it works on a phone as well as a browser, ...\"). Give it the room it needs." },
  { key: "unsourced_behavior", strength: "strong", pattern: new RegExp(`\\b${WHO}\\s+(?:(?:usually|always|often|mostly|really|first|tend to|will|all|rarely|never|don't|do not)\\s+)*${DOES}\\b`, "i"), unless: SOURCE_CUE,
    why: "a claim about what people do, with no source", fix: "Name the source (a study, our own test numbers, what a customer told us) or state it as the principle we follow." },
  { key: "phrase_stack", strength: "strong", pattern: /\w, (by|from|in|with|for|on) [^,.!?]{1,25}, (by|from|in|with|for|on|and) /i,
    why: "a verbless stack of phrases (\"Their stories, by phone, in a book\") reads like a spec sheet", fix: "Make it a sentence with a verb: who does what, and what they get." },
  { key: "ai_words", strength: "strong", pattern: new RegExp(`\\b(${AI_WORDS.join("|")})\\b`, "i"),
    why: "a word AI overuses and people rarely say", fix: "Use the plain word (show, use, important, careful) or cut it." },
  { key: "significance", strength: "strong", pattern: /\b(stands as|serves as an? |is a testament|plays an? (vital|crucial|pivotal|key) role|a pivotal moment|indelible|deeply rooted|evolving landscape|in today'?s (fast-paced|digital|modern) world|more than just an?|in the heart of|commitment to (excellence|quality|innovation|sustainability|our customers)|rich (history|heritage|tapestry)|diverse (array|range) of)\b/i,
    why: "puffed-up significance", fix: "Say what it does, with is, are or has." },
  { key: "both_sides", strength: "strong", pattern: /\b(there are pros and cons|it depends on your (needs|goals|situation|preferences)|there'?s no one-size-fits-all|ultimately, (it|the (choice|decision)) (depends|comes down to|is yours)|both have their (merits|place))\b/i,
    why: "won't pick a side", fix: "Pick one, say why, and say who should pick the other." },
  { key: "filler", strength: "strong", pattern: /\b(it'?s (important|worth|crucial) (to note|noting|to remember)|it is essential to|in order to stay|whether you'?re an? [^.!?]{1,30} or an? |look no further|say goodbye to|dive (into|in)|rest assured|when it comes to)\b/i,
    why: "throat-clearing before the point", fix: "Start with the point." },
  { key: "trailing_ing", strength: "strong", pattern: /, (highlighting|underscoring|emphasizing|showcasing|reflecting|symbolizing|fostering|ensuring|cementing|solidifying|paving the way)\b/i,
    why: "a tacked-on \"-ing\" clause claiming meaning", fix: "End the sentence; make the claim its own sentence with a fact, or cut it." },
  { key: "deserve", strength: "strong", pattern: /\b(because (you|they|every \w+|your \w+) deserves?|deserves? (the best|nothing less|better)|elevate your|unlock the (power|potential))\b/i,
    why: "a slogan in place of a reason", fix: "Give the real reason in the buyer's words." },
  { key: "em_dash", strength: "strong", pattern: /—|\s–\s/,
    why: "an em dash, the most-spotted AI punctuation (never, unless the voice asks for them)", fix: "Use a comma, a period or parentheses, or split it into two sentences." },
  { key: "hype", strength: "strong", pattern: /\b(game[- ]chang(er|ers|ing)|revolutioni[sz](e|es|ing)|transformative|cutting[- ]edge|state[- ]of[- ]the[- ]art|seamless(ly)?|supercharge[sd]?|next[- ]level|world[- ]class|best[- ]in[- ]class|second to none|one[- ]stop[- ]shop|secret sauce|unsung hero)\b/i,
    why: "hype words that could sit on any product's page", fix: "Say what it does and the detail that proves it." },
  { key: "hook_line", strength: "strong", pattern: /\b(here'?s the (thing|kicker|catch|deal|truth)|let'?s (be honest|face it|dive in|break (it|this) down)|the truth is,|picture this|imagine a world|spoiler( alert)?:|buckle up)\b|(^|[.!?]\s+)(the (result|answer|best part|catch|kicker|secret|twist|difference|good news|bottom line)|why does (this|it|that) matter|what does (this|that) mean|sound familiar)\?/i,
    why: "a scripted hook or a question the writer answers at once (\"The result?\")", fix: "Say the thing directly." },
  { key: "vague_source", strength: "strong", pattern: /\b(experts (say|agree|argue|believe|recommend)|studies (show|have shown|suggest)|research (shows|suggests|has shown)|industry (reports|experts|observers)|observers (say|note|have)|many (people|customers|users|parents|owners) (say|agree|find|swear)|it'?s (widely|commonly|generally) (known|accepted|believed))\b/i,
    why: "a claim pinned on unnamed experts or studies", fix: "Name the source and what it found, or drop the claim." },
  { key: "wrap_up", strength: "strong", pattern: /(^|[.!?]\s+|\n)(in (conclusion|summary)|to (sum|wrap) (it |this |things )?up|all in all|at the end of the day|the bottom line is)\b/i,
    why: "a canned summary at the end", fix: "End on the last useful thing: the next step or the strongest fact." },
  { key: "placeholder", strength: "fail", pattern: /\[(your|insert|add|company|business|brand|product|name|date|year|founder|city|phone|email|address)\b[^\]]{0,40}\]|\bINSERT_[A-Z_]+|\bPASTE_[A-Z_]+_HERE\b|\blorem ipsum\b|\b\d{4}-XX-XX\b|\(add [^)]{1,40} here\)/i,
    why: "template text left in", fix: "Put the real detail in, or cut the line." },
  { key: "markup_leftover", strength: "fail", pattern: /\*\*[^*\n]{1,80}\*\*|(^|\n)#{1,4} \S|\[[^\]]{1,60}\]\(https?:|contentReference\[|oaicite|utm_source=(chatgpt|openai|copilot|perplexity|claude|gemini)|referrer=grok|\bturn0search\d/i,
    why: "Markdown or chatbot markup showing in the finished text (check the rendered text, not Markdown source)", fix: "Render it, or remove the marks." },
  // Added 2026-12-22 from the deep research (docs/voice/human-content.md): Wikipedia's "Signs of AI writing" (rev. 2026-12-06),
  // the expert-reader study (Russell, Karpinska & Iyyer, ACL 2025) and editors' lists.
  { key: "interpretive_hedge", strength: "strong", pattern: /\bshould (?:be seen|be understood|be read|be viewed) as\b|\bthe available (?:information|evidence|data) (?:does not|doesn't) (?:establish|show|confirm)\b|\bit remains (?:unclear|to be seen) whether\b|\bis best understood as\b/i,
    why: "a hedge about how to read a fact (a 2026 model habit)", fix: "Say what is known and what isn't, plainly." },
  { key: "false_exclusive", strength: "strong", pattern: /\b(what (?:most|many) (?:people|founders|owners|buyers) (?:miss|get wrong|don'?t (?:know|realize|get))|(?:few|most) people (?:realize|know|notice) (?:that|this)|nobody (?:talks|tells you) about|the (?:secret|trick) (?:most|nobody|no one))\b/i,
    why: "false exclusivity (\"what most people miss\")", fix: "Give the fact; let the reader decide it's news." },
  { key: "formula_ending", strength: "strong", pattern: /(^|[.!?]\s+|\n)(despite (?:these|its|their|the|some) (?:challenges|limitations|drawbacks)|looking ahead,|as (?:we|the industry) (?:look|move)s? (?:ahead|forward)|the future (?:of [a-z ]{1,30} )?(?:looks|is) bright|only time will tell)/i,
    why: "a formula ending (\"Despite these challenges...\", \"the future looks bright\")", fix: "End on the last useful fact or the next step." },
  { key: "stock_name", strength: "strong", pattern: /\b(?:[Mm]eet|[Tt]ake|[Cc]onsider|[Ii]magine|[Ss]ay) (Sarah|Emily|Jessica|Emma|Olivia|Sophia|Maya|Priya|Alex|Jordan|Jake|Mike)\b(?=,| (?:a|an|who|runs|owns|is|wants|has)\b)/,
    why: "a stock example person (\"Meet Sarah, a busy...\"), the name AI picks for made-up people", fix: "Use a real, sourced example, or describe the situation without inventing a person." },
  { key: "magic_adverb", strength: "weak", pattern: /\b(quietly|fundamentally|profoundly|deeply|incredibly) (?!rooted\b)[a-z]+/i,
    why: "an adverb doing the work a fact should", fix: "Cut it, or replace it with the detail that proves it." },
  { key: "rather_than", strength: "weak", pattern: /\brather than\b/i,
    why: "a \"Y rather than X\" contrast, the newer form of not-X-but-Y", fix: "Say Y; drop X unless a reader really assumes it." },
  { key: "importance_flag", strength: "weak", pattern: /\b(?:this|that|it|which) matters because\b|\bwhy (?:this|that|it) matters\b|\bhere'?s why (?:this|that|it) matters\b|\bmatters more than ever\b/i,
    why: "a line telling the reader something matters, in place of showing what it costs or changes", fix: "Say what happens to the reader, with the number or example." },
  { key: "trailing_ing", strength: "weak", pattern: /,\s+(?:highlighting|underscoring|emphasi[sz]ing|reflecting|showcasing|ensuring|reinforcing|demonstrating|illustrating|signal(?:l)?ing|cementing|paving|making it (?:easier|easy|simple|possible)|allowing (?:you|them|users|owners|teams)|enabling (?:you|them|users|owners|teams)|helping (?:you|them|users|owners|teams))\b[^.!?\n]{3,90}[.!?]/i,
    why: "a comment tacked on the end of the sentence as an \"-ing\" clause (models do this about five times as often as people)", fix: "End the sentence at the comma. If the tail is a fact, give it its own sentence." },
  { key: "vague_link", strength: "weak", pattern: /\b(?:is|are|was|were|has been|have been) (?:closely |often )?(?:associated|linked|connected) with\b|\bin connection with\b/i,
    why: "\"associated with\" in place of saying what happened", fix: "Say who did what." },
  { key: "name_drop", strength: "weak", pattern: /\b(?:featured in|has been (?:covered|featured) by|independent coverage|an? (?:active|strong) (?:social media|online) presence|widely (?:recognized|cited|covered))\b/i,
    why: "media or presence name-dropping", fix: "Cite the one source that matters and what it said, or cut it." },
  // Weak: only a problem when two or more show up together.
  { key: "hedge_stack", strength: "weak", pattern: /\b(may|might|could|perhaps|possibly|potentially|arguably|somewhat|generally|typically)\b[^.!?]{0,60}\b(may|might|could|perhaps|possibly|potentially|arguably|somewhat|generally|typically|can help)\b/i,
    why: "two hedges in one sentence", fix: "Keep the one true qualifier and say what it depends on." },
  { key: "echo_opening", strength: "weak", pattern: /(^|[.,;:]\s*)(same|their own|your own|every|each|no|more|less|all)\s[^,.;:!?]{1,25}[,;]\s*\2\s[^,.;:!?]{1,25}/i,
    why: "the same opening word repeated for rhythm (\"same curls, same freckles\")", fix: "Keep the most telling detail; say it once." },
  { key: "transition_opener", strength: "weak", pattern: /(^|[.!?]\s+)(Moreover|Furthermore|Additionally|In addition|Notably|Importantly|Crucially|Ultimately),/,
    why: "an essay transition at the start of a sentence", fix: "Drop it; the order of the sentences already says it." },
  { key: "rule_of_three", strength: "weak", pattern: /\b[a-z]+(ful|ive|ous|less|able|ible|ic|al|ant|ent|ing|ly|ed), [a-z]+(ful|ive|ous|less|able|ible|ic|al|ant|ent|ing|ly|ed),? and [a-z]+(ful|ive|ous|less|able|ible|ic|al|ant|ent|ing|ly|ed)\b/i,
    why: "three adjectives in a row to sound thorough", fix: "Keep the one that's true and specific." },
  { key: "false_range", strength: "weak", pattern: /\bfrom [a-z]+( [a-z]+)? to [a-z]+( [a-z]+)?, /i,
    why: "a \"from X to Y\" range that names no real span", fix: "Name who it's for." },
  { key: "corrective", strength: "weak", pattern: /\bshould (not|never) be confused with\b|\brather than (simply|just|merely)\b/i,
    why: "a correction nobody asked for", fix: "Say what it is." },
  { key: "emoji_bullet", strength: "weak", pattern: /(^|\n)\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u,
    why: "an emoji starting a heading or list line", fix: "Drop it, or use one where a person would." },
  { key: "colon_reveal", strength: "weak", pattern: /^[^:.!?]{3,40}: [a-z]/m,
    why: "a set-up and colon reveal", fix: "Say it straight in one sentence." },
];

export type VoiceFinding = { key: string; level: "fail" | "rewrite"; text: string; why: string; fix: string };

// The first match whose sentence doesn't carry the tell's `unless` (a named source clears a behaviour claim).
function firstMatch(text: string, t: Tell): RegExpMatchArray | null {
  if (!t.unless) return text.match(t.pattern);
  const re = new RegExp(t.pattern.source, t.pattern.flags.includes("g") ? t.pattern.flags : t.pattern.flags + "g");
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    const start = Math.max(text.lastIndexOf(". ", at), text.lastIndexOf("! ", at), text.lastIndexOf("? ", at), text.lastIndexOf("\n", at)) + 1;
    const ends = [". ", "! ", "? ", "\n"].map((e) => text.indexOf(e, at)).filter((i) => i >= 0);
    const sentence = text.slice(start, ends.length ? Math.min(...ends) + 1 : text.length);
    if (!t.unless.test(sentence)) return m;
  }
  return null;
}

// Plain text in, findings out (strip HTML first; check rendered text, not Markdown source). Strong
// tells and chat leftovers always report; weak tells report only when two or more show up together,
// as the research advises. `allow`: tell keys this voice uses on purpose (its profile's `allow`).
export function voiceProblems(raw: string, opts: { allow?: readonly string[] } = {}): VoiceFinding[] {
  const text = raw.replace(/[\u2018\u2019]/g, "'"); // curly apostrophes read like straight ones ("isn’t just")
  const out: VoiceFinding[] = [];
  const weak: VoiceFinding[] = [];
  const allowed = new Set(opts.allow ?? []);
  for (const t of TELLS) {
    if (allowed.has(t.key) && t.strength !== "fail") continue;
    const m = firstMatch(text, t);
    if (!m) continue;
    const f: VoiceFinding = { key: t.key, level: t.strength === "fail" ? "fail" : "rewrite", text: m[0].trim(), why: t.why, fix: t.fix };
    (t.strength === "weak" ? weak : out).push(f);
  }
  if (weak.length >= 2) out.push(...weak);
  return out;
}

// ---- The rubric a second model scores against (and a person can use by hand).
export type RubricLine = { key: string; name: string; ask: string; hard?: boolean };
export const VOICE_RUBRIC: readonly RubricLine[] = [
  { key: "commits", name: "Commits", ask: "Does it make one clear point and recommend something, early? Any both-sides or 'it depends' without saying what it depends on scores 2 or less." },
  { key: "specific", name: "Specific", ask: "Could this line only be about this product? Count the names, numbers and concrete details. Adjectives don't count." },
  { key: "said", name: "Sounds said", ask: "Read it aloud. Would a person, or a good marketing page, say it this way? Phrases and fragments are fine where strong marketing copy uses them (headlines, feature lists, buttons), each one a whole idea. Stiff words, or explanations chopped into fragments, score 3 or less." },
  { key: "unpacked", name: "Unpacked", ask: "Can a first-time reader get every idea without guessing what a word stands for? A clause that squeezes several ideas into a list of bare topic words (\"buyers check phones, weather and pets\") scores 2: each idea gets written out the way the reader would ask it, and the layout makes room. Shortness never excuses a line the reader has to decode." },
  { key: "their_words", name: "Their words", ask: "Does it use the reader's words (from the profile's samples and say-list), not marketing or internal words?" },
  { key: "clean", name: "No tells", ask: "Any pattern from the tells list (em dashes unless the profile allows them, contrast framing, forced threes, squeezed lists of bare words, unsourced claims about what people do, AI words, hype, hook questions, unnamed experts, canned wrap-ups, puffed significance, trailing -ing)? Each one costs a point." },
  { key: "shape", name: "Fits the channel", ask: "Is the format right for the channel (paragraphs, lists only for lists, no decorative bold, headings or emoji)?" },
  { key: "true", name: "True", ask: "Is every checkable fact in the brief's proof list? Checkable means a number, price, date, name, feature, result, quote, review, ranking or certification about us, our product or our customers. Advice and opinions that follow the brief's position (its reason and its exception included) are not facts, and neither is a made-up example plainly offered as one (\"say your shop gets a rush in May\") that states nothing about us. A claim about what people do, want or check is a checkable fact too: it needs a named source or our own numbers, or it must be put as the principle we follow. Any invented checkable fact fails.", hard: true },
];
export const RUBRIC_PASS = { each: 4, hardMustBe: 5, maxRounds: 2 } as const;

const list = (xs: readonly string[]) => xs.map((x) => `- ${x}`).join("\n");

function profileBlock(p: VoiceProfile): string {
  return [
    `<voice_profile brand="${p.brand}">`,
    `Reader: ${p.reader}`,
    `Voice: ${p.voice}`,
    `This, not that:\n${list(p.pairs.map((x) => `${x.is}, not ${x.isNot}`))}`,
    p.say.length ? `Words our buyers use: ${p.say.join(", ")}` : "",
    `</voice_profile>`,
    `<examples>\n${p.samples.map((s) => `<example>${s}</example>`).join("\n")}\n</examples>`,
  ].filter(Boolean).join("\n");
}

function briefBlock(b: VoiceBrief): string {
  return `<brief channel="${b.channel}">\nReader: ${b.reader}\nPoint: ${b.point}\nOur position: ${b.position}\nFacts you may use (and no others; advice that follows our position needs no proof, a number or claim about us does):\n${list(b.proof)}\nChannel: ${CHANNEL_NOTES[b.channel]}\n</brief>`;
}

// What a brief is missing before anyone writes. An empty position is the equivocation problem.
export function briefGaps(b: Partial<VoiceBrief>): string[] {
  const gaps: string[] = [];
  if (!b.reader?.trim()) gaps.push("Who reads it?");
  if (!b.point?.trim()) gaps.push("What one thing should they believe or do?");
  if (!b.position?.trim() || /\bit depends\b|\bor\b.*\bor\b/i.test(b.position)) gaps.push("What do we recommend, in one sentence, without 'it depends'?");
  if (!b.proof?.length) gaps.push("Which facts, numbers or customer words can it use?");
  return gaps;
}

// The writer's prompt: profile, examples, brief, positive rules. No tells list on purpose.
export function writerPrompt(p: VoiceProfile, b: VoiceBrief): string {
  return [
    `You write for ${p.brand}. Write like the person in the voice profile, matching the examples' rhythm, word choice and punctuation. The examples show the voice; don't copy their content.`,
    profileBlock(p),
    briefBlock(b),
    codexBlock(b.channel, 3),
    `How to write it:\n${list(p.allow?.includes("em_dash") ? HUMAN_RULES : [...HUMAN_RULES, PUNCTUATION_RULE])}`,
    `Reply with the copy only.`,
  ].filter(Boolean).join("\n\n");
}

// The editor's prompt: a fresh reviewer (ideally another model family) scores the draft, quoting
// the line behind every lost point and giving the rewrite. Reasoning before the score, because
// that cuts a judge's bias toward text that sounds like its own.
export function editorPrompt(p: VoiceProfile, b: VoiceBrief, draft: string): string {
  return [
    `You are a sharp human editor for ${p.brand}. You did not write this draft. Your job is to make it sound like a real person who has decided what they think.`,
    profileBlock(p),
    briefBlock(b),
    `<draft>\n${draft}\n</draft>`,
    `Score each line from 1 to 5. For every score under 5, quote the exact words and give your rewrite.\n${VOICE_RUBRIC.map((r) => `- ${r.name}: ${r.ask}`).join("\n")}`,
    `Tells to look for:\n${list(TELLS.filter((t) => t.strength !== "fail" && !p.allow?.includes(t.key)).map((t) => `${t.why}: ${t.fix}`))}`,
    `Think it through first, then answer in JSON: {"scores": {${VOICE_RUBRIC.map((r) => `"${r.key}": n`).join(", ")}}, "notes": [{"quote": "...", "problem": "...", "rewrite": "..."}], "revised": "the full improved copy"}`,
  ].join("\n\n");
}

// Code decides the verdict from the scores.
export function rubricVerdict(scores: Record<string, number>): { pass: boolean; low: string[] } {
  const low = VOICE_RUBRIC.filter((r) => (scores[r.key] ?? 0) < (r.hard ? RUBRIC_PASS.hardMustBe : RUBRIC_PASS.each)).map((r) => r.name);
  return { pass: low.length === 0, low };
}

export const VOICE_STEPS: readonly string[] = [
  "Brief: reader, the one point, our position, the facts allowed (`briefGaps` must be empty). The position comes from the brand's charter (`stanceFor`, `briefFromStance`, stance.ts), never from a person on the spot.",
  "Draft from the brand's voice profile and 3 to 5 real human examples for the channel (`writerPrompt`).",
  "Code check (`voiceProblems`): fix every finding.",
  "A fresh reviewer, another model family where you can, scores it against `VOICE_RUBRIC` (`editorPrompt`); code decides (`rubricVerdict`).",
  "Revise once; stop after two rounds (later rounds drift).",
  "The owner's 👍/👎 and notes become lessons, and lines they like join the examples.",
];
