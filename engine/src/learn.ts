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

import type { Stance } from "./stance.js";
import type { Claim } from "./claims.js";
import type { VoiceProfile } from "./voice.js";

export type Scope = "org" | "department" | "brand" | "persona" | "channel" | "user";
export const SCOPES: readonly Scope[] = ["org", "department", "brand", "persona", "channel", "user"];

export type LayerDoc = {
  voice?: string; // who is talking, to whom, how (the most specific layer's wins)
  reader?: string;
  pairs?: { is: string; isNot: string }[];
  say?: string[]; // words this layer's buyers use
  avoid?: string[]; // words and phrases never used (checker only, never shown to the writer)
  samples?: string[]; // real examples in this voice; the most specific layer's come first
  stances?: Stance[];
  never?: string[]; // what we never recommend, claim or do
  tone?: string[]; // "shorter sentences", "less formal"
  structure?: string[]; // "lead with the price", "bullets for steps"
  claims?: Claim[];
  notClaim?: string[];
  allow?: string[]; // tell keys this voice uses on purpose ("em_dash"); any layer's yes counts, and "no em dashes" takes it back
};
export type ListField = Exclude<keyof LayerDoc, "voice" | "reader">;
export const LIST_FIELDS: readonly ListField[] = ["pairs", "say", "avoid", "samples", "stances", "never", "tone", "structure", "claims", "notClaim", "allow"];

export type Layer = { id: string; scope: Scope; name: string; parent: string | null; owner?: string | null; doc: LayerDoc; version: number };

export type Merged = Required<Omit<LayerDoc, "voice" | "reader">> & { voice: string; reader: string; from: string[] };

const key = (v: unknown): string => (typeof v === "string" ? v.trim().toLowerCase() : v && typeof v === "object" && "key" in v ? `stance:${String((v as Stance).key)}` : v && typeof v === "object" && "id" in v ? `claim:${String((v as Claim).id)}` : JSON.stringify(v));
const uniq = <T>(xs: T[]): T[] => {
  const seen = new Set<string>();
  return xs.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
};
const MAX_SAMPLES = 5;

// Top (org) to bottom (user).
export function mergeLayers(chain: readonly Pick<Layer, "id" | "doc">[]): Merged {
  const m: Merged = { voice: "", reader: "", pairs: [], say: [], avoid: [], samples: [], stances: [], never: [], tone: [], structure: [], claims: [], notClaim: [], allow: [], from: [] };
  for (const { id, doc } of chain) {
    m.from.push(id);
    if (doc.voice?.trim()) m.voice = doc.voice;
    if (doc.reader?.trim()) m.reader = doc.reader;
    for (const f of ["pairs", "say", "avoid", "never", "tone", "structure", "notClaim", "allow"] as const) (m[f] as unknown[]).push(...((doc[f] as unknown[]) ?? []));
    m.samples = [...(doc.samples ?? []), ...m.samples]; // more specific examples first
    for (const s of doc.stances ?? []) m.stances = [...m.stances.filter((x) => x.key !== s.key), s];
    m.claims.push(...(doc.claims ?? []));
  }
  for (const f of ["pairs", "say", "avoid", "never", "tone", "structure", "notClaim", "claims", "allow"] as const) (m as unknown as Record<string, unknown[]>)[f] = uniq((m as unknown as Record<string, unknown[]>)[f]);
  m.samples = uniq(m.samples).slice(0, MAX_SAMPLES);
  // Stricter wins: an avoided word can't be a "say" word, and a never-claim removes the claim.
  const avoided = m.avoid.map((a) => a.toLowerCase());
  m.say = m.say.filter((w) => !avoided.some((a) => w.toLowerCase().includes(a)));
  const blocked = m.notClaim.map((n) => n.toLowerCase());
  m.claims = m.claims.filter((c) => !blocked.some((b) => c.text.toLowerCase().includes(b) || c.match.some((x) => x.toLowerCase().includes(b))));
  return m;
}

// The merged chain as the stack's VoiceProfile, so writerPrompt and editorPrompt read it unchanged.
export function profileFrom(brand: string, m: Merged): VoiceProfile {
  return { brand, reader: m.reader, voice: [m.voice, ...m.tone].filter(Boolean).join(" "), pairs: m.pairs, samples: m.samples, say: m.say, allow: m.allow };
}

// Avoided words in a draft (the checker's half of the profile).
export function avoidProblems(text: string, m: Merged): { quote: string; why: string }[] {
  const t = text.toLowerCase();
  return m.avoid.filter((a) => a.trim() && t.includes(a.toLowerCase())).map((a) => ({ quote: a, why: "This voice never uses it." }));
}

// ---- Feedback.
export type FeedbackKind = "word" | "stance" | "example" | "tone" | "structure" | "claim";
export type Patch = { field: ListField; op: "add" | "remove"; value: unknown };
export type Reading = { kind: FeedbackKind; patches: Patch[]; guarded: boolean; summary: string };

export const GUARDED = /\b(price|pricing|refund|guarantee|legal|lawyer|law|compliance|complian\w*|privacy|health|medical|safety|safe|discount|claim|statistic|stat|percent)\b|\d+\s?%/i;
const NEG = /\b(don'?t|do not|never|stop|no more|avoid|hate|ban|not)\b/i;
const QUOTED = /["“]([^"“”]{2,60})["”]|‘([^‘’]{2,60})’|(?:^|[\s(])'([^']{2,60})'(?=$|[\s.,;:!?)])/g;

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "note";
const STOP = new Set("the a an and or but we our us you your i it this that is are be to of for in on with would never dont don't do not say said always think believe recommend".split(" "));
const keywords = (t: string) => [...new Set((t.toLowerCase().match(/[a-z0-9$']+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)))].slice(0, 6);

function quotes(note: string): string[] {
  return [...note.matchAll(QUOTED)].map((m) => (m[1] ?? m[2] ?? m[3]).trim()).filter(Boolean);
}

// Code reads the note. null = it can't tell; ask the model with feedbackPrompt.
export function readFeedback(note: string, piece?: string): Reading | null {
  const n = note.trim();
  if (!n) return null;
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
    return { kind: "word", guarded: GUARDED.test(n), summary: `words: say "${instead[1]}", not "${instead[2]}"`, patches: [{ field: "say", op: "add", value: instead[1] }, { field: "avoid", op: "add", value: instead[2] }] };
  if (q.length && NEG.test(n))
    return { kind: "word", guarded: false, summary: `words: never "${q.join('", "')}"`, patches: q.map((w) => ({ field: "avoid" as const, op: "add" as const, value: w })) };
  if (piece?.trim() && /\b(more like this|like this one|this is (good|great|perfect|it)|love (this|it)|keep this|nailed it|exactly (right|it)|use this as an example)\b/i.test(n))
    return { kind: "example", guarded: false, summary: "examples: added this piece", patches: [{ field: "samples", op: "add", value: piece.trim() }] };
  if (piece?.trim() && /\b(never like this|not like this|bad example|remove this example)\b/i.test(n))
    return { kind: "example", guarded: false, summary: "examples: took this piece out", patches: [{ field: "samples", op: "remove", value: piece.trim() }] };
  const never = n.match(/\bwe(?:'d| would)? never (recommend|sell|do|offer|suggest|push)\b(.*)$/i);
  if (never) return { kind: "stance", guarded: GUARDED.test(n), summary: `what we think: never ${never[1]}${never[2]}`.replace(/[.!]+$/, ""), patches: [{ field: "never", op: "add", value: `${never[1]}${never[2]}`.replace(/[.!]+$/, "").trim() }] };
  const stance = n.match(/\b(?:we (?:believe|think|always recommend|recommend|always|prefer)|our (?:view|position|stance) is|we'?re (?:for|against))\b\s*(.+)$/i);
  if (stance) {
    const position = stance[1].replace(/^that\s+/i, "").replace(/[.!]+$/, "");
    const s: Stance = { key: slug(position), topic: position, match: keywords(position), position: position[0].toUpperCase() + position.slice(1) + ".", because: "The owner said so.", source: "owner", evidence: [n] };
    return { kind: "stance", guarded: GUARDED.test(n), summary: `what we think: ${position}`, patches: [{ field: "stances", op: "add", value: s }] };
  }
  const struct = n.match(/\b(lead with [^.,;]+|start with [^.,;]+|put [^.,;]+ first|use bullets[^.,;]*|fewer bullets|no bullets|shorter paragraphs|one idea per [a-z]+|too long|cut it (down|in half)|shorter|get to the point)\b/i);
  if (struct) {
    const tip = /too long|shorter|cut it|get to the point/i.test(struct[1]) ? "Shorter: cut every line that doesn't move the reader." : struct[1][0].toUpperCase() + struct[1].slice(1) + ".";
    return { kind: "structure", guarded: false, summary: `structure: ${tip}`, patches: [{ field: "structure", op: "add", value: tip }] };
  }
  const tone = n.match(/\b(?:too|way too|a bit|kind of|so) (formal|casual|salesy|pushy|stiff|corporate|cute|cheesy|robotic|fluffy|wordy|gushy|hypey|stuffy|cold|jargony)\b|\b(more|less) (casual|formal|friendly|direct|warm|playful|confident|technical|salesy|hype)\b|\bsounds like (ai|a robot|marketing|a brochure|chatgpt)\b/i);
  if (tone) {
    const OPP: Record<string, string> = { formal: "plainer and more relaxed", casual: "a little more polished", salesy: "calmer: inform, don't pitch", pushy: "calmer: inform, don't pitch", hypey: "calmer: inform, don't pitch", stiff: "looser, like talking out loud", corporate: "like a person, not a company", stuffy: "like a person, not a company", cute: "straighter, fewer jokes", cheesy: "straighter, fewer jokes", robotic: "like a person talking", fluffy: "concrete: facts over adjectives", wordy: "fewer words", gushy: "warm but plain", cold: "warmer", jargony: "plain words a customer uses" };
    const tip = tone[1] ? `Sound ${OPP[tone[1].toLowerCase()] ?? `less ${tone[1]}`}.` : tone[2] ? `Sound ${tone[2].toLowerCase()} ${tone[3].toLowerCase()}.` : "Sound like a person talking, not marketing.";
    return { kind: "tone", guarded: false, summary: `tone: ${tip}`, patches: [{ field: "tone", op: "add", value: tip }] };
  }
  return null;
}

// For notes code can't read: the model's job, answered in JSON and checked by parseReading.
export function feedbackPrompt(note: string, piece?: string): string {
  return [
    "Someone gave feedback on a piece of writing. Turn it into small changes to their voice profile.",
    piece ? `<piece>\n${piece}\n</piece>` : "",
    `<feedback>\n${note}\n</feedback>`,
    `Pick ONE kind: word (words to use or avoid), stance (what we think or never do), example (keep or drop this piece as an example), tone, structure, or claim (a fact, number or promise we can't make).\nFields you may change: ${LIST_FIELDS.filter((f) => f !== "claims").join(", ")}. A stance value is {"key","topic","match":[],"position","because","source":"owner"}.\nUse only what the feedback says. Invent nothing.`,
    `Answer in JSON only: {"kind": "...", "summary": "what changed, in a few plain words", "patches": [{"field": "...", "op": "add" | "remove", "value": ...}]}`,
  ].filter(Boolean).join("\n\n");
}

// The model's answer, checked: known kind and fields, no claims added, claims and money guarded.
export function parseReading(raw: string, note: string): Reading | null {
  let j: { kind?: string; summary?: string; patches?: Patch[] };
  try {
    j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  } catch {
    return null;
  }
  const kinds: FeedbackKind[] = ["word", "stance", "example", "tone", "structure", "claim"];
  if (!j.kind || !kinds.includes(j.kind as FeedbackKind) || !Array.isArray(j.patches) || !j.patches.length) return null;
  const patches = j.patches.filter((p) => p && LIST_FIELDS.includes(p.field) && p.field !== "claims" && (p.op === "add" || p.op === "remove") && p.value != null);
  if (!patches.length) return null;
  for (const p of patches) if (p.field === "stances" && (typeof p.value !== "object" || !(p.value as Stance).key || !(p.value as Stance).position)) return null;
  const kind = j.kind as FeedbackKind;
  return { kind, patches: patches.slice(0, 6), guarded: kind === "claim" || patches.some((p) => p.field === "notClaim") || GUARDED.test(note), summary: String(j.summary ?? kind).slice(0, 160) };
}

// Which layer a reading changes: claims go to the nearest claims owner (brand or org); everything
// else to the narrowest layer in the chain (the person who spoke).
export function targetLayer(chain: readonly Layer[], r: Reading): Layer {
  if (r.kind === "claim" || r.patches.some((p) => p.field === "notClaim")) {
    for (let i = chain.length - 1; i >= 0; i--) if (chain[i].scope === "brand" || chain[i].scope === "org") return chain[i];
  }
  return chain[chain.length - 1];
}

// Apply patches; returns the new doc and the patches that changed something (so undo is exact).
export function applyPatches(doc: LayerDoc, patches: readonly Patch[]): { doc: LayerDoc; applied: Patch[] } {
  const out: LayerDoc = JSON.parse(JSON.stringify(doc));
  const applied: Patch[] = [];
  for (const p of patches) {
    const list = ((out[p.field] as unknown[]) ?? []).slice();
    const k = key(p.value);
    const at = list.findIndex((x) => key(x) === k);
    if (p.op === "add") {
      if (at >= 0 && JSON.stringify(list[at]) === JSON.stringify(p.value)) continue;
      if (at >= 0) {
        applied.push({ field: p.field, op: "remove", value: list[at] });
        list.splice(at, 1);
      }
      list.push(p.value);
      applied.push(p);
    } else {
      if (at < 0) continue;
      applied.push({ field: p.field, op: "remove", value: list[at] });
      list.splice(at, 1);
    }
    (out as Record<string, unknown>)[p.field] = list;
  }
  return { doc: out, applied };
}

export function invert(patches: readonly Patch[]): Patch[] {
  return [...patches].reverse().map((p) => ({ ...p, op: p.op === "add" ? "remove" : "add" }));
}

// The same change from this many people under one layer moves up to it.
export const PROMOTE_AT = 3;
export function promotions(children: readonly { layer: string; patches: Patch[]; kind: FeedbackKind }[]): Patch[] {
  const by = new Map<string, { p: Patch; who: Set<string> }>();
  for (const c of children) {
    if (c.kind === "claim" || c.kind === "example") continue; // examples and claims stay personal
    for (const p of c.patches) {
      if (p.op !== "add") continue;
      const k = `${p.field}|${key(p.value)}`;
      const e = by.get(k) ?? { p, who: new Set<string>() };
      e.who.add(c.layer);
      by.set(k, e);
    }
  }
  return [...by.values()].filter((e) => e.who.size >= PROMOTE_AT).map((e) => e.p);
}

const LABEL: Record<Scope, string> = { org: "the company voice", department: "your team's voice", brand: "the brand voice", persona: "this persona", channel: "this channel's tone", user: "your voice" };
export const layerLabel = (l: Pick<Layer, "scope" | "name">) => (l.scope === "user" ? LABEL.user : `${LABEL[l.scope]} (${l.name})`);

// One plain line per layer, for "show me my voice".
export function describeChain(chain: readonly Layer[]): string[] {
  return chain.map((l) => {
    const d = l.doc;
    const bits = [d.voice ? "voice set" : "", ...LIST_FIELDS.map((f) => ((d[f] as unknown[])?.length ? `${(d[f] as unknown[]).length} ${f}` : ""))].filter(Boolean);
    return `${layerLabel(l)}, version ${l.version}: ${bits.join(", ") || "nothing of its own yet"}`;
  });
}

// The MCP tools every app offers, so "I don't like this" works the same in each connector.
export const VOICE_TOOLS = [
  { name: "voice_feedback", description: "Tell the voice what you liked or didn't. It learns: words, tone, examples, what we think. Claims and money changes wait for the owner.", input: { note: "string (what you think, in your own words)", piece: "string, optional (the text you're reacting to)" } },
  { name: "voice_profile", description: "Show the voice layer by layer (company, team, brand, persona, you) with each version.", input: {} },
  { name: "voice_history", description: "The recent changes to the voice, newest first, with what each one did.", input: { limit: "number, optional" } },
  { name: "voice_undo", description: "Put back one change by its number from voice_history.", input: { change: "number" } },
  { name: "voice_check", description: "Check a draft against the voice: AI tells, avoided words and claims not on the list.", input: { text: "string" } },
] as const;
