"use strict";
// A voice that learns (Ben, 2026-11-01): "'I don't like this,' you'd say in an MCP, and it would
// say, 'Okay, great. We've learned. We've updated your persona, or updated your examples.' ...
// multiple different departments ... each individual user ... a full system that scales across
// numerous different applications."
//
// The plan in words:
// 1. A voice is a CHAIN of layers: org, then department, then brand, then persona, then channel,
//    then user. Each layer holds only what it changes. The writer reads the merged chain.
// 2. Merging: tone, examples and stances get more specific as you go down. The never-list, avoided
//    words and the never-claim list only grow (stricter wins). A lower layer can't use a word an
//    upper layer avoids, and can't add claims: claims belong to the layer's claims owner.
// 3. Feedback ("I don't like this") is read by code first: a quoted word, a tone word, "more like
//    this", "we'd never". Code turns it into small add/remove patches on ONE layer, the narrowest
//    that fits. Only notes code can't read go to a model (feedbackPrompt), and its answer is checked.
// 4. Claims, money, legal and safety notes are never applied by themselves: they wait for the
//    layer's owner. Everything else applies now, as a new version, and can be undone.
// 5. The same note from 3 or more people under one layer moves up to that layer (promotions).
// The store that keeps the versions is voice-store.ts; this file is pure.
Object.defineProperty(exports, "__esModule", { value: true });
exports.VOICE_TOOLS = exports.layerLabel = exports.PROMOTE_AT = exports.GUARDED = exports.LIST_FIELDS = exports.SCOPES = void 0;
exports.mergeLayers = mergeLayers;
exports.profileFrom = profileFrom;
exports.avoidProblems = avoidProblems;
exports.readFeedback = readFeedback;
exports.feedbackPrompt = feedbackPrompt;
exports.parseReading = parseReading;
exports.targetLayer = targetLayer;
exports.applyPatches = applyPatches;
exports.invert = invert;
exports.promotions = promotions;
exports.describeChain = describeChain;
exports.SCOPES = ["org", "department", "brand", "persona", "channel", "user"];
exports.LIST_FIELDS = ["pairs", "say", "avoid", "samples", "stances", "never", "tone", "structure", "claims", "notClaim", "allow"];
const key = (v) => (typeof v === "string" ? v.trim().toLowerCase() : v && typeof v === "object" && "key" in v ? `stance:${String(v.key)}` : v && typeof v === "object" && "id" in v ? `claim:${String(v.id)}` : JSON.stringify(v));
const uniq = (xs) => {
    const seen = new Set();
    return xs.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
};
const MAX_SAMPLES = 5;
// Top (org) to bottom (user).
function mergeLayers(chain) {
    const m = { voice: "", reader: "", pairs: [], say: [], avoid: [], samples: [], stances: [], never: [], tone: [], structure: [], claims: [], notClaim: [], allow: [], from: [] };
    for (const { id, doc } of chain) {
        m.from.push(id);
        if (doc.voice?.trim())
            m.voice = doc.voice;
        if (doc.reader?.trim())
            m.reader = doc.reader;
        for (const f of ["pairs", "say", "avoid", "never", "tone", "structure", "notClaim", "allow"])
            m[f].push(...(doc[f] ?? []));
        m.samples = [...(doc.samples ?? []), ...m.samples]; // more specific examples first
        for (const s of doc.stances ?? [])
            m.stances = [...m.stances.filter((x) => x.key !== s.key), s];
        m.claims.push(...(doc.claims ?? []));
    }
    for (const f of ["pairs", "say", "avoid", "never", "tone", "structure", "notClaim", "claims", "allow"])
        m[f] = uniq(m[f]);
    m.samples = uniq(m.samples).slice(0, MAX_SAMPLES);
    // Stricter wins: an avoided word can't be a "say" word, and a never-claim removes the claim.
    const avoided = m.avoid.map((a) => a.toLowerCase());
    m.say = m.say.filter((w) => !avoided.some((a) => w.toLowerCase().includes(a)));
    const blocked = m.notClaim.map((n) => n.toLowerCase());
    m.claims = m.claims.filter((c) => !blocked.some((b) => c.text.toLowerCase().includes(b) || c.match.some((x) => x.toLowerCase().includes(b))));
    return m;
}
// The merged chain as the stack's VoiceProfile, so writerPrompt and editorPrompt read it unchanged.
function profileFrom(brand, m) {
    return { brand, reader: m.reader, voice: [m.voice, ...m.tone].filter(Boolean).join(" "), pairs: m.pairs, samples: m.samples, say: m.say, allow: m.allow };
}
// Avoided words in a draft (the checker's half of the profile).
function avoidProblems(text, m) {
    const t = text.toLowerCase();
    return m.avoid.filter((a) => a.trim() && t.includes(a.toLowerCase())).map((a) => ({ quote: a, why: "This voice never uses it." }));
}
exports.GUARDED = /\b(price|pricing|refund|guarantee|legal|lawyer|law|compliance|complian\w*|privacy|health|medical|safety|safe|discount|claim|statistic|stat|percent)\b|\d+\s?%/i;
const NEG = /\b(don'?t|do not|never|stop|no more|avoid|hate|ban|not)\b/i;
const QUOTED = /["“]([^"“”]{2,60})["”]|‘([^‘’]{2,60})’|(?:^|[\s(])'([^']{2,60})'(?=$|[\s.,;:!?)])/g;
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "note";
const STOP = new Set("the a an and or but we our us you your i it this that is are be to of for in on with would never dont don't do not say said always think believe recommend".split(" "));
const keywords = (t) => [...new Set((t.toLowerCase().match(/[a-z0-9$']+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)))].slice(0, 6);
function quotes(note) {
    return [...note.matchAll(QUOTED)].map((m) => (m[1] ?? m[2] ?? m[3]).trim()).filter(Boolean);
}
// Code reads the note. null = it can't tell; ask the model with feedbackPrompt.
function readFeedback(note, piece) {
    const n = note.trim();
    if (!n)
        return null;
    const q = quotes(n);
    // Em dashes are off for every voice until its owner says otherwise (Ben, 2026-11-03).
    if (/\bem[- ]?dash(es)?\b/i.test(n)) {
        const off = /\b(no|never|don'?t|do not|stop|avoid|hate|without|ban)\b/i.test(n);
        return { kind: "tone", guarded: false, summary: off ? "punctuation: no em dashes" : "punctuation: em dashes are fine in this voice", patches: [{ field: "allow", op: off ? "remove" : "add", value: "em_dash" }] };
    }
    if (/\b(not true|isn'?t true|can'?t (say|claim)|cannot (say|claim)|claim|statistic|number is wrong|we can'?t promise)\b/i.test(n) || (/\d+\s?%/.test(n) && NEG.test(n)))
        return { kind: "claim", guarded: true, summary: `claims: never claim ${q[0] ? `"${q[0]}"` : "what this note names"}`, patches: [{ field: "notClaim", op: "add", value: q[0] ?? n }] };
    const instead = n.match(/\b(?:say|use|write)\s+["“']([^"“”']{2,60})["”']\s+(?:instead of|not|rather than)\s+["“']([^"“”']{2,60})["”']/i);
    if (instead)
        return { kind: "word", guarded: exports.GUARDED.test(n), summary: `words: say "${instead[1]}", not "${instead[2]}"`, patches: [{ field: "say", op: "add", value: instead[1] }, { field: "avoid", op: "add", value: instead[2] }] };
    if (q.length && NEG.test(n))
        return { kind: "word", guarded: false, summary: `words: never "${q.join('", "')}"`, patches: q.map((w) => ({ field: "avoid", op: "add", value: w })) };
    if (piece?.trim() && /\b(more like this|like this one|this is (good|great|perfect|it)|love (this|it)|keep this|nailed it|exactly (right|it)|use this as an example)\b/i.test(n))
        return { kind: "example", guarded: false, summary: "examples: added this piece", patches: [{ field: "samples", op: "add", value: piece.trim() }] };
    if (piece?.trim() && /\b(never like this|not like this|bad example|remove this example)\b/i.test(n))
        return { kind: "example", guarded: false, summary: "examples: took this piece out", patches: [{ field: "samples", op: "remove", value: piece.trim() }] };
    const never = n.match(/\bwe(?:'d| would)? never (recommend|sell|do|offer|suggest|push)\b(.*)$/i);
    if (never)
        return { kind: "stance", guarded: exports.GUARDED.test(n), summary: `what we think: never ${never[1]}${never[2]}`.replace(/[.!]+$/, ""), patches: [{ field: "never", op: "add", value: `${never[1]}${never[2]}`.replace(/[.!]+$/, "").trim() }] };
    const stance = n.match(/\b(?:we (?:believe|think|always recommend|recommend|always|prefer)|our (?:view|position|stance) is|we'?re (?:for|against))\b\s*(.+)$/i);
    if (stance) {
        const position = stance[1].replace(/^that\s+/i, "").replace(/[.!]+$/, "");
        const s = { key: slug(position), topic: position, match: keywords(position), position: position[0].toUpperCase() + position.slice(1) + ".", because: "The owner said so.", source: "owner", evidence: [n] };
        return { kind: "stance", guarded: exports.GUARDED.test(n), summary: `what we think: ${position}`, patches: [{ field: "stances", op: "add", value: s }] };
    }
    const struct = n.match(/\b(lead with [^.,;]+|start with [^.,;]+|put [^.,;]+ first|use bullets[^.,;]*|fewer bullets|no bullets|shorter paragraphs|one idea per [a-z]+|too long|cut it (down|in half)|shorter|get to the point)\b/i);
    if (struct) {
        const tip = /too long|shorter|cut it|get to the point/i.test(struct[1]) ? "Shorter: cut every line that doesn't move the reader." : struct[1][0].toUpperCase() + struct[1].slice(1) + ".";
        return { kind: "structure", guarded: false, summary: `structure: ${tip}`, patches: [{ field: "structure", op: "add", value: tip }] };
    }
    const tone = n.match(/\b(?:too|way too|a bit|kind of|so) (formal|casual|salesy|pushy|stiff|corporate|cute|cheesy|robotic|fluffy|wordy|gushy|hypey|stuffy|cold|jargony)\b|\b(more|less) (casual|formal|friendly|direct|warm|playful|confident|technical|salesy|hype)\b|\bsounds like (ai|a robot|marketing|a brochure|chatgpt)\b/i);
    if (tone) {
        const OPP = { formal: "plainer and more relaxed", casual: "a little more polished", salesy: "calmer: inform, don't pitch", pushy: "calmer: inform, don't pitch", hypey: "calmer: inform, don't pitch", stiff: "looser, like talking out loud", corporate: "like a person, not a company", stuffy: "like a person, not a company", cute: "straighter, fewer jokes", cheesy: "straighter, fewer jokes", robotic: "like a person talking", fluffy: "concrete: facts over adjectives", wordy: "fewer words", gushy: "warm but plain", cold: "warmer", jargony: "plain words a customer uses" };
        const tip = tone[1] ? `Sound ${OPP[tone[1].toLowerCase()] ?? `less ${tone[1]}`}.` : tone[2] ? `Sound ${tone[2].toLowerCase()} ${tone[3].toLowerCase()}.` : "Sound like a person talking, not marketing.";
        return { kind: "tone", guarded: false, summary: `tone: ${tip}`, patches: [{ field: "tone", op: "add", value: tip }] };
    }
    return null;
}
// For notes code can't read: the model's job, answered in JSON and checked by parseReading.
function feedbackPrompt(note, piece) {
    return [
        "Someone gave feedback on a piece of writing. Turn it into small changes to their voice profile.",
        piece ? `<piece>\n${piece}\n</piece>` : "",
        `<feedback>\n${note}\n</feedback>`,
        `Pick ONE kind: word (words to use or avoid), stance (what we think or never do), example (keep or drop this piece as an example), tone, structure, or claim (a fact, number or promise we can't make).\nFields you may change: ${exports.LIST_FIELDS.filter((f) => f !== "claims").join(", ")}. A stance value is {"key","topic","match":[],"position","because","source":"owner"}.\nUse only what the feedback says. Invent nothing.`,
        `Answer in JSON only: {"kind": "...", "summary": "what changed, in a few plain words", "patches": [{"field": "...", "op": "add" | "remove", "value": ...}]}`,
    ].filter(Boolean).join("\n\n");
}
// The model's answer, checked: known kind and fields, no claims added, claims and money guarded.
function parseReading(raw, note) {
    let j;
    try {
        j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    }
    catch {
        return null;
    }
    const kinds = ["word", "stance", "example", "tone", "structure", "claim"];
    if (!j.kind || !kinds.includes(j.kind) || !Array.isArray(j.patches) || !j.patches.length)
        return null;
    const patches = j.patches.filter((p) => p && exports.LIST_FIELDS.includes(p.field) && p.field !== "claims" && (p.op === "add" || p.op === "remove") && p.value != null);
    if (!patches.length)
        return null;
    for (const p of patches)
        if (p.field === "stances" && (typeof p.value !== "object" || !p.value.key || !p.value.position))
            return null;
    const kind = j.kind;
    return { kind, patches: patches.slice(0, 6), guarded: kind === "claim" || patches.some((p) => p.field === "notClaim") || exports.GUARDED.test(note), summary: String(j.summary ?? kind).slice(0, 160) };
}
// Which layer a reading changes: claims go to the nearest claims owner (brand or org); everything
// else to the narrowest layer in the chain (the person who spoke).
function targetLayer(chain, r) {
    if (r.kind === "claim" || r.patches.some((p) => p.field === "notClaim")) {
        for (let i = chain.length - 1; i >= 0; i--)
            if (chain[i].scope === "brand" || chain[i].scope === "org")
                return chain[i];
    }
    return chain[chain.length - 1];
}
// Apply patches; returns the new doc and the patches that changed something (so undo is exact).
function applyPatches(doc, patches) {
    const out = JSON.parse(JSON.stringify(doc));
    const applied = [];
    for (const p of patches) {
        const list = (out[p.field] ?? []).slice();
        const k = key(p.value);
        const at = list.findIndex((x) => key(x) === k);
        if (p.op === "add") {
            if (at >= 0 && JSON.stringify(list[at]) === JSON.stringify(p.value))
                continue;
            if (at >= 0) {
                applied.push({ field: p.field, op: "remove", value: list[at] });
                list.splice(at, 1);
            }
            list.push(p.value);
            applied.push(p);
        }
        else {
            if (at < 0)
                continue;
            applied.push({ field: p.field, op: "remove", value: list[at] });
            list.splice(at, 1);
        }
        out[p.field] = list;
    }
    return { doc: out, applied };
}
function invert(patches) {
    return [...patches].reverse().map((p) => ({ ...p, op: p.op === "add" ? "remove" : "add" }));
}
// The same change from this many people under one layer moves up to it.
exports.PROMOTE_AT = 3;
function promotions(children) {
    const by = new Map();
    for (const c of children) {
        if (c.kind === "claim" || c.kind === "example")
            continue; // examples and claims stay personal
        for (const p of c.patches) {
            if (p.op !== "add")
                continue;
            const k = `${p.field}|${key(p.value)}`;
            const e = by.get(k) ?? { p, who: new Set() };
            e.who.add(c.layer);
            by.set(k, e);
        }
    }
    return [...by.values()].filter((e) => e.who.size >= exports.PROMOTE_AT).map((e) => e.p);
}
const LABEL = { org: "the company voice", department: "your team's voice", brand: "the brand voice", persona: "this persona", channel: "this channel's tone", user: "your voice" };
const layerLabel = (l) => (l.scope === "user" ? LABEL.user : `${LABEL[l.scope]} (${l.name})`);
exports.layerLabel = layerLabel;
// One plain line per layer, for "show me my voice".
function describeChain(chain) {
    return chain.map((l) => {
        const d = l.doc;
        const bits = [d.voice ? "voice set" : "", ...exports.LIST_FIELDS.map((f) => (d[f]?.length ? `${d[f].length} ${f}` : ""))].filter(Boolean);
        return `${(0, exports.layerLabel)(l)}, version ${l.version}: ${bits.join(", ") || "nothing of its own yet"}`;
    });
}
// The MCP tools every app offers, so "I don't like this" works the same in each connector.
exports.VOICE_TOOLS = [
    { name: "voice_feedback", description: "Tell the voice what you liked or didn't. It learns: words, tone, examples, what we think. Claims and money changes wait for the owner.", input: { note: "string (what you think, in your own words)", piece: "string, optional (the text you're reacting to)" } },
    { name: "voice_profile", description: "Show the voice layer by layer (company, team, brand, persona, you) with each version.", input: {} },
    { name: "voice_history", description: "The recent changes to the voice, newest first, with what each one did.", input: { limit: "number, optional" } },
    { name: "voice_undo", description: "Put back one change by its number from voice_history.", input: { change: "number" } },
    { name: "voice_check", description: "Check a draft against the voice: AI tells, avoided words and claims not on the list.", input: { text: "string" } },
];
