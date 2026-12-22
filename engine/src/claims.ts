// Claims checked by code (Ben, 2026-11-01: "what else might we need to get even closer?"). Every
// number, promise, "the first/only/best" and compliance word in our copy must come from a claims
// list with its source, or it doesn't ship. The writer may only use claims on the list; this is the
// check that proves it did. Legal-facing companies keep their approved statistics here verbatim.

export type Claim = {
  id: string;
  text: string; // the approved wording
  match: string[]; // words or numbers that show a sentence is using this claim ("40%", "soc 2")
  source: string; // where it's proven: a test result, a report, a page, legal's approval
  expires?: string; // YYYY-MM-DD; after this the claim needs a fresh source
  about?: string; // another company this claim is about ("Lovable"). Then source must be a link to their own page and expires is required.
};

// A fact about a named rival is the claim most likely to be wrong by next month and the one with the lowest bar for a
// false advertising complaint, so it needs the rival's own page as its source and a checked-by date no further out than this.
export const RIVAL_CLAIM_DAYS = 45;
export function rivalClaimErrors(c: Claim, today = new Date().toISOString().slice(0, 10)): string[] {
  if (!c.about || !c.about.trim()) return [];
  const errs: string[] = [];
  if (!/^https:\/\/\S+/.test(c.source.trim())) errs.push(`claim "${c.id}" is about ${c.about}: its source must start with a link to their own page`);
  if (!c.expires || !/^\d{4}-\d{2}-\d{2}$/.test(c.expires)) errs.push(`claim "${c.id}" is about ${c.about}: it needs an expires date (YYYY-MM-DD)`);
  else if (c.expires > new Date(Date.parse(today) + RIVAL_CLAIM_DAYS * 86400000).toISOString().slice(0, 10)) errs.push(`claim "${c.id}" is about ${c.about}: expires may be at most ${RIVAL_CLAIM_DAYS} days out, so the fact gets read again`);
  return errs;
}

export type ClaimsList = { approved: Claim[]; never?: string[] }; // never: phrases we may not claim at all

export type ClaimKind = "number" | "money" | "superlative" | "promise" | "compliance" | "never";
export type ClaimProblem = { quote: string; kind: ClaimKind; why: string; fix: string };

// The shapes that make a sentence a claim. Superlatives only count with "the" or as fixed phrases,
// so "the first page" is caught but "first, pick a size" isn't.
const SHAPES: readonly { kind: Exclude<ClaimKind, "never">; re: RegExp }[] = [
  { kind: "money", re: /\$\s?\d[\d,]*(\.\d+)?/ },
  { kind: "number", re: /\b\d[\d,]*(\.\d+)?\s?(%|percent\b|x\b|times\b|hours?\b|minutes?\b|days?\b|weeks?\b|customers?\b|firms?\b|users?\b|people\b|clients?\b|teams?\b)|\b\d[\d,]*\+?\s+(happy |satisfied |real )?(families|parents|businesses|companies|orders|reviews|stars|sold|downloads|members|subscribers|lawyers|attorneys|law firms|books|buyers|shoppers)\b|\b\d(\.\d)?\s?(out of 5|\/5|stars?)\b/i },
  { kind: "superlative", re: /\bthe (first|only|fastest|best|leading|safest|most (trusted|secure|popular|loved))\b|#1\b|\bnumber one\b|\bindustry[- ]leading\b|\bbest[- ]in[- ]class\b|\bworld[- ]class\b/i },
  { kind: "promise", re: /\bguarantee[ds]?\b|\b100%\b|\brisk[- ]free\b|\bnever (fails|loses|breaks)\b|\balways works\b/i },
  { kind: "compliance", re: /\bcompliant\b|\bcertified\b|\bsoc ?2\b|\bhipaa\b|\bgdpr\b|\biso ?27001\b|\bfedramp\b|\bencrypted\b/i },
];

const norm = (t: string) => t.toLowerCase().replace(/\s+/g, " ");
const sentences = (text: string) => text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

// Every sentence that makes a claim must match an approved, unexpired claim. Returns what to fix.
export function claimProblems(text: string, list: ClaimsList, today = new Date().toISOString().slice(0, 10)): ClaimProblem[] {
  const out: ClaimProblem[] = [];
  for (const s of sentences(text)) {
    const n = norm(s);
    for (const phrase of list.never ?? [])
      if (phrase.trim() && n.includes(norm(phrase))) out.push({ quote: s, kind: "never", why: `"${phrase}" is on the never-claim list.`, fix: "Take it out." });
    const shape = SHAPES.find((sh) => sh.re.test(s));
    if (!shape) continue;
    const claim = list.approved.find((c) => c.match.some((m) => m.trim() && n.includes(norm(m))));
    if (!claim) out.push({ quote: s, kind: shape.kind, why: `A ${shape.kind} claim that isn't on the claims list.`, fix: "Use an approved claim's wording, or cut it." });
    else if (claim.expires && claim.expires < today) out.push({ quote: s, kind: shape.kind, why: `Claim "${claim.id}" expired on ${claim.expires}.`, fix: `Get a fresh source for it (${claim.source}) or cut it.` });
  }
  return out;
}

// For the writer: what it may claim, as positive instructions (the never list stays in the checker).
export function claimsBlock(list: ClaimsList): string {
  if (!list.approved.length) return "<claims>\nMake no claims with numbers, promises, rankings or certifications.\n</claims>";
  return `<claims>\nThe only claims you may make, in this wording:\n${list.approved.map((c) => `- ${c.text}`).join("\n")}\n</claims>`;
}
