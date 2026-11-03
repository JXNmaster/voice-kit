"use strict";
// The voice interview (Ben, 2026-11-03): "a system that helps people define their voice step by step, the way a
// project manager would ... Which one sounds more like you? This or this? ... Those are iterative."
// Plan: Magic Wand doc "the voice interview" (https://claude.ai/artifact/CfuFd38Z7uoBbyRnj7t3NW).
//
// Mostly picks, not writing. One cheap model call writes every candidate line up front (`candidatesPrompt`,
// checked by `parseCandidates`); code runs the rounds (`nextStep`, `answer`), so a round costs nothing and waits for
// nothing. Every answer becomes a `Reading`: the app saves it with voiceStore.learn(layer, { note, reading }), so each
// step is a numbered change the owner can undo, the same record "I don't like this" writes. Pure: no storage, no AI.
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTERVIEW_LIMITS = exports.VOICE_DIALS = void 0;
exports.candidatesPrompt = candidatesPrompt;
exports.parseCandidates = parseCandidates;
exports.startInterview = startInterview;
exports.nextStep = nextStep;
exports.answer = answer;
exports.checkPrompt = checkPrompt;
const learn_js_1 = require("./learn.js");
const stance_js_1 = require("./stance.js");
const voice_js_1 = require("./voice.js");
const tone = (t) => ({ field: "tone", op: "add", value: t });
const pair = (is, isNot) => ({ field: "pairs", op: "add", value: { is, isNot } });
const structure = (t) => ({ field: "structure", op: "add", value: t });
exports.VOICE_DIALS = [
    { key: "warmth", name: "Warmth", low: "cool and matter-of-fact", high: "warm and personal",
        saves: { low: [pair("matter-of-fact", "cold")], mid: [pair("friendly", "gushing")], high: [pair("warm and personal", "gushing")] } },
    { key: "formality", name: "Formality", low: "relaxed, with contractions, like talking", high: "polished, complete sentences",
        saves: { low: [tone("Relaxed: contractions, talk like you would out loud.")], mid: [], high: [tone("Polished: complete sentences, no slang.")] } },
    { key: "length", name: "Length", low: "short and punchy", high: "fuller, explains the why",
        saves: { low: [structure("Short: one idea per line, cut anything that doesn't move the reader.")], mid: [], high: [structure("Explain the why in a sentence or two; people here like to understand.")] } },
    { key: "authority", name: "Authority", low: "a friendly neighbor who's been there", high: "an expert who tells it straight",
        saves: { low: [tone("Sound like a friendly neighbor who has been there.")], mid: [], high: [tone("Sound like the expert who tells it straight.")] } },
    { key: "energy", name: "Energy", low: "calm and quiet", high: "upbeat and excited",
        saves: { low: [pair("calm", "flat")], mid: [], high: [pair("upbeat", "hypey")] } },
    { key: "selling", name: "Selling", low: "informs and lets them decide", high: "asks for the sale plainly",
        saves: { low: [tone("Inform and let people decide; never push.")], mid: [], high: [tone("Ask for the sale plainly once the reason is clear.")] } },
    { key: "humor", name: "Humor", low: "straight, no jokes", high: "a light joke now and then",
        saves: { low: [pair("straight", "stiff")], mid: [], high: [pair("a little playful", "jokey")] } },
];
exports.INTERVIEW_LIMITS = { rounds: 12, cards: 4, stories: 5, checks: 3 };
function candidatesPrompt(b, dials = exports.VOICE_DIALS) {
    return [
        `You help ${b.name} find its voice. ${b.name}: ${b.what}`,
        `Facts you may use (and no others):\n${b.facts.map((f) => `- ${f}`).join("\n") || "- (none: talk about what the business does, with no numbers or promises)"}`,
        b.ownLines?.length ? `Lines the owner wrote (their real voice; don't copy them):\n${b.ownLines.slice(0, 5).map((l) => `- ${l}`).join("\n")}` : "",
        `For each dial below, write ONE line a customer might read on ${b.name}'s home page or in a reply, three ways: low, mid and high. The three say the same thing; only the dial changes. One or two sentences, under 35 words, plain words, punctuated with commas, periods and parentheses. No numbers, prices, guarantees or claims that aren't in the facts.`,
        `Dials:\n${dials.map((d) => `- ${d.key}: low = ${d.low}; high = ${d.high}`).join("\n")}`,
        `Answer in JSON only: {${dials.map((d) => `"${d.key}": {"low": "...", "mid": "...", "high": "..."}`).join(", ")}}`,
    ].filter(Boolean).join("\n\n");
}
// A dial whose lines are missing, too long or carry an AI tell is dropped (the rounds skip it).
function parseCandidates(raw, dials = exports.VOICE_DIALS) {
    let j = {};
    try {
        j = JSON.parse(String(raw).replace(/^```(?:json)?\s*|\s*```$/g, ""));
    }
    catch {
        return {};
    }
    const out = {};
    for (const d of dials) {
        const v = j[d.key];
        const lines = ["low", "mid", "high"].map((k) => String(v?.[k] ?? "").trim());
        if (lines.some((l) => l.length < 8 || l.length > 260 || (0, voice_js_1.voiceProblems)(l).length))
            continue;
        if (new Set(lines).size < 3)
            continue;
        out[d.key] = { low: lines[0], mid: lines[1], high: lines[2] };
    }
    return out;
}
const STORY_KEYS = ["weekly_question", "never", "turn_away", "trade_gets_wrong", "too_expensive"];
function startInterview(c, cards = []) {
    const dials = {};
    for (const d of exports.VOICE_DIALS)
        if (c[d.key])
            dials[d.key] = { lean: null, pos: null, settled: false };
    return { v: 1, dials, rounds: 0, cards: cards.slice(0, exports.INTERVIEW_LIMITS.cards), cardsDone: 0, stories: STORY_KEYS.slice(0, exports.INTERVIEW_LIMITS.stories), storiesDone: 0, checks: 0, done: false };
}
const side = (n) => (n < 0 ? "low" : n > 0 ? "high" : "mid");
function nextStep(s, c) {
    if (s.done)
        return { kind: "done" };
    if (s.cards.length)
        return { kind: "card", line: s.cards[0].line, ask: "Would you say this?" };
    const open = exports.VOICE_DIALS.filter((d) => s.dials[d.key] && !s.dials[d.key].settled && c[d.key]);
    if (s.rounds < exports.INTERVIEW_LIMITS.rounds && open.length) {
        const first = open.find((d) => s.dials[d.key].lean === null);
        const d = first ?? open[0];
        const st = s.dials[d.key], cand = c[d.key];
        const [x, y] = first ? ["low", "high"] : ["mid", side(st.lean ?? 0)];
        // Which one shows first alternates by round, so a person who always taps the first card doesn't set every dial.
        const flip = s.rounds % 2 === 1;
        const sides = flip ? [y, x] : [x, y];
        return { kind: "pair", dial: d.key, ask: "Which sounds more like you?", a: cand[sides[0]], b: cand[sides[1]], sides };
    }
    if (s.stories.length) {
        const q = stance_js_1.STANCE_QUESTIONS.find((x) => x.key === s.stories[0]);
        return { kind: "story", key: q.key, ask: q.ask };
    }
    if (s.checks < exports.INTERVIEW_LIMITS.checks)
        return { kind: "check", ask: "Here's your voice on your own business. Does it sound like you?" };
    return { kind: "done" };
}
const clip = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const copy = (s) => JSON.parse(JSON.stringify(s));
const noteReading = (note, piece) => { const r = note?.trim() ? (0, learn_js_1.readFeedback)(note, piece) : null; return r ? [{ note: note, reading: r }] : []; };
function answer(s0, c, step, a) {
    const s = copy(s0);
    if (a.kind === "skip") {
        s.done = true;
        return { state: s, readings: [], message: "Saved what you told me. You can pick this up again any time." };
    }
    if (step.kind === "card" && a.kind === "card") {
        const line = s.cards.shift();
        s.cardsDone++;
        if (a.say === "yes")
            return { state: s, readings: [{ note: `Interview: "would you say this?" yes`, reading: { kind: "example", guarded: false, summary: "examples: a line you'd say", patches: [{ field: "samples", op: "add", value: line.line }] } }] };
        return { state: s, readings: noteReading(a.note, line.line) };
    }
    if (step.kind === "pair" && a.kind === "pair") {
        const st = s.dials[step.dial];
        s.rounds++;
        const dial = exports.VOICE_DIALS.find((d) => d.key === step.dial);
        const extra = noteReading(a.note);
        if (a.pick === "neither") {
            st.settled = true;
            return { state: s, readings: extra };
        }
        const pos = a.pick === "both" ? 0 : { low: -1, mid: 0, high: 1 }[step.sides[a.pick]];
        if (st.lean === null && a.pick !== "both") {
            st.lean = pos;
            return { state: s, readings: extra };
        }
        st.pos = pos;
        st.settled = true;
        const saves = dial.saves[side(st.pos)];
        return { state: s, readings: [...(saves.length ? [{ note: `Interview: ${dial.name.toLowerCase()} is ${side(st.pos) === "mid" ? "in the middle" : side(st.pos) === "low" ? dial.low : dial.high}`, reading: { kind: "tone", guarded: false, summary: `voice: ${dial.name.toLowerCase()}`, patches: saves } }] : []), ...extra] };
    }
    if (step.kind === "story" && a.kind === "story") {
        s.stories.shift();
        s.storiesDone++;
        const text = clip(String(a.text ?? "").trim(), 400);
        if (!text)
            return { state: s, readings: [] };
        const q = stance_js_1.STANCE_QUESTIONS.find((x) => x.key === step.key);
        if (q.kind === "never")
            return { state: s, readings: [{ note: `Interview: ${q.ask} ${text}`, reading: { kind: "stance", guarded: learn_js_1.GUARDED.test(text), summary: `what we think: never ${clip(text, 60)}`, patches: [{ field: "never", op: "add", value: text }] } }] };
        const stance = { key: `owner-${q.key}`, topic: q.ask, match: [], position: text, because: "The owner said so.", source: "owner", evidence: [text] };
        return { state: s, readings: [{ note: `Interview: ${q.ask} ${text}`, reading: { kind: "stance", guarded: learn_js_1.GUARDED.test(text), summary: `what we think: ${clip(text, 60)}`, patches: [{ field: "stances", op: "add", value: stance }] } }] };
    }
    if (step.kind === "check" && a.kind === "check") {
        s.checks++;
        if (a.ok) {
            s.done = true;
            return { state: s, readings: [], message: "Great. Magic Wand writes like this from now on." };
        }
        const r = noteReading(a.note);
        if (s.checks >= exports.INTERVIEW_LIMITS.checks)
            s.done = true;
        return { state: s, readings: r, message: r.length ? undefined : "Tell me what's off in a few words: a word you'd never say, too formal, too salesy, shorter..." };
    }
    return { state: s0, readings: [], message: "That answer doesn't fit this step." };
}
// ---- The "here's you" check: the owner's hero line and one paragraph, in the voice as it now stands.
function checkPrompt(b, voiceText) {
    return [
        `Write for ${b.name} (${b.what}) in the voice below: one headline under 10 words and one paragraph of 2 or 3 sentences for its home page.`,
        voiceText,
        `Facts you may use (and no others):\n${b.facts.map((f) => `- ${f}`).join("\n") || "- (none: no numbers or promises)"}`,
        `Punctuate with commas, periods and parentheses. Answer in JSON only: {"headline": "...", "paragraph": "..."}`,
    ].join("\n\n");
}
