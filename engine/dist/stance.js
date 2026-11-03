"use strict";
// Stances (Ben, 2026-11-01): "How do you get the decision of what we think in there? Imagine that
// I'm writing 2,000 programmatic blog articles ... Every single one of our products ... needs to
// function headlessly. Having me involved is a defect." Research and sources: docs/voice/stances.md.
//
// The answer in code: nobody writes 2,000 opinions. A brand holds one CHARTER (3 to 5 beliefs and
// 20 to 40 stances on the questions its buyers keep asking, each with its reason and the one thing
// that would flip it). Each page gets its position by matching its question to a stance and adding
// that page's own facts. A question with no stance goes down the GAP_LADDER (evidence, then a rule
// from the beliefs, then the narrow honest default), never up to Ben. A programmatic page exists only
// when it has its own facts and a stance (`programmaticGate`), which is also what Google's scaled
// content policy asks for.
Object.defineProperty(exports, "__esModule", { value: true });
exports.RELEASE_INTAKE = exports.STANCE_QUESTIONS = exports.CHARTER_SOURCES = exports.PROGRAMMATIC_MIN_FACTS = exports.OWNER_ONLY = exports.GAP_LADDER = void 0;
exports.charterGaps = charterGaps;
exports.stanceFor = stanceFor;
exports.ownerOnly = ownerOnly;
exports.programmaticGate = programmaticGate;
exports.briefFromStance = briefFromStance;
exports.charterPrompt = charterPrompt;
const HEDGE = /\bit depends\b|\bthere are pros and cons\b|\bthe choice is yours\b|\bboth (are|have)\b/i;
// What a charter is missing before it can drive content.
function charterGaps(c) {
    const gaps = [];
    if (!c.forWho?.trim())
        gaps.push("Who is it for?");
    if (!c.notFor?.trim())
        gaps.push("Who is it not for?");
    const n = c.beliefs?.length ?? 0;
    if (n < 3 || n > 5)
        gaps.push(`Keep 3 to 5 beliefs (has ${n}).`);
    if (!c.stances?.length)
        gaps.push("No stances yet: start from the questions buyers ask most.");
    for (const s of c.stances ?? []) {
        if (!s.position?.trim() || HEDGE.test(s.position))
            gaps.push(`"${s.topic}": the position must pick a side (put the condition in "unless").`);
        if (!s.because?.trim())
            gaps.push(`"${s.topic}": say why.`);
        if (!s.match?.length)
            gaps.push(`"${s.topic}": add the words that match it.`);
    }
    for (const r of c.rivals ?? [])
        if (!r.whenTheyWin?.trim())
            gaps.push(`${r.name}: say honestly when they're the better pick.`);
    return gaps;
}
const words = (t) => t.toLowerCase().match(/[a-z0-9$']+/g) ?? [];
// The stance a page's question falls under, or null (a gap). Scored by matched words, then phrases.
function stanceFor(c, question) {
    const q = ` ${words(question).join(" ")} `;
    let best = null;
    for (const s of c.stances) {
        const score = s.match.reduce((n, m) => n + (q.includes(` ${words(m).join(" ")} `) ? words(m).length : 0), 0);
        if (score > 0 && (!best || score > best.score))
            best = { s, score };
    }
    return best?.s ?? null;
}
// No stance for a question: work down this ladder. Nobody is asked unless the topic is the owner's
// alone, and even then the page doesn't wait.
exports.GAP_LADDER = [
    { step: "evidence", source: "evidence", how: "Decide from what we can show: test results, customer feedback and help-chat themes, rivals' public reviews, the idea research. Save it as a new stance with its evidence." },
    { step: "rule", source: "rule", how: "Apply the charter's beliefs to the question. If a belief decides it, save the stance and name the belief in 'because'." },
    { step: "default", source: "default", how: "Take the narrow honest claim: recommend one option for the reader named in the brief and name the one condition that flips it. Mark it 'default' so the analyst checks it against results." },
    { step: "guarded", source: "default", how: "Money, health, legal, safety and pricing claims never get a new stance: say only what the facts and the constitution allow." },
];
// Topics only the owner can settle (their price, policies, story, guarantees). Magic Wand asks the
// owner these once in plain words, after the build, and writes the narrow default meanwhile.
exports.OWNER_ONLY = ["price", "refund", "guarantee", "policy", "hours", "warranty", "story", "founder"];
function ownerOnly(question) {
    const w = words(question);
    return exports.OWNER_ONLY.some((t) => w.includes(t) || w.includes(`${t}s`));
}
// Google: scaled pages are abuse when they add "little to no value to users, no matter how it's
// created". So a programmatic page must answer its own question with its own facts and a stance.
exports.PROGRAMMATIC_MIN_FACTS = 3;
function programmaticGate(c, row) {
    const shared = new Set((row.templateFacts ?? []).map((f) => f.trim().toLowerCase()));
    const own = row.facts.filter((f) => f.trim() && !shared.has(f.trim().toLowerCase()));
    const stance = stanceFor(c, row.question);
    const why = [];
    if (own.length < exports.PROGRAMMATIC_MIN_FACTS)
        why.push(`Only ${own.length} facts of its own (needs ${exports.PROGRAMMATIC_MIN_FACTS}): it would be a template with the nouns swapped.`);
    if (!stance)
        why.push("No stance answers its question: resolve the gap first (GAP_LADDER) or don't make the page.");
    return { ok: why.length === 0, stance, why };
}
// A stance plus a page's facts become the voice brief (voice.ts), so the writer starts decided.
function briefFromStance(c, s, page) {
    return {
        reader: page.reader ?? c.forWho,
        point: s.topic,
        position: s.unless ? `${s.position} Unless ${s.unless}.` : s.position,
        proof: [...page.facts, s.because, ...(s.evidence ?? [])].filter(Boolean),
        channel: page.channel,
    };
}
// Where a charter comes from, by context. Mining what exists beats asking: open questions about
// values come back generic; corrections and real stories don't.
exports.CHARTER_SOURCES = {
    business_tester: [
        "The idea record: target_audience (who it's for), hypothesis (the core belief), ai_stance, price and cost sheet",
        "The idea research and the scout's rival list",
        "Rivals' public reviews: what buyers praise and complain about, in their words",
        "Test results: which ad angle and page won, and the exit-question answers",
        "Customer feedback themes and help-chat questions (src/feedback.ts)",
        "The constitution: honest, real value, never exploit impulses",
    ],
    magic_wand: [
        "The interview the owner already gave about their app",
        `The stance questions (STANCE_QUESTIONS), asked once after the first build, skippable`,
        "Their own words online: the site they have, replies to reviews, social posts",
        "Every correction in the builder chat (\"we'd never say that\") becomes an owner stance",
    ],
    company: [
        "The positioning and messaging doc (the message house) and the brand voice guide",
        "Sales calls, win/loss notes and support tickets: the questions buyers really ask",
        "For a release: the requirements doc, release notes and the demo (RELEASE_INTAKE)",
        "Published pieces leadership stands behind",
    ],
};
exports.STANCE_QUESTIONS = [
    { key: "weekly_question", kind: "story", fills: "stances", ask: "What's a question customers ask you every week, and what do you tell them?" },
    { key: "best_customer", kind: "story", fills: "forWho", ask: "Think of a customer you loved working with. What made them a great fit?" },
    { key: "turn_away", kind: "story", fills: "notFor", ask: "Who would you gently send somewhere else, and why?" },
    { key: "trade_gets_wrong", kind: "story", fills: "beliefs", ask: "What do most people in your line of work get wrong?" },
    { key: "never", kind: "never", fills: "never", ask: "What would you never do or sell, even if someone asked?" },
    { key: "unsure_buyer", kind: "pick", fills: "stances", ask: "When someone's unsure, do you steer them to the cheaper option or the one you think is best?" },
    { key: "too_expensive", kind: "story", fills: "stances", ask: "What do you say when someone tells you it's too expensive?" },
    { key: "rival_fit", kind: "pick", fills: "rivals", ask: "If a competitor was the better fit for someone, would you tell them? Who, and when?" },
    { key: "why_started", kind: "story", fills: "beliefs", ask: "Why did you start this?" },
    { key: "how_you_sound", kind: "pick", fills: "voice", ask: "With customers, are you more the friendly neighbor or the expert who tells it straight?" },
];
// A release (product marketing): most fields fill themselves from the requirements doc and release
// notes; the product marketer approves claims. In a regulated or legal-facing company that approval
// is the right human step, not a defect.
exports.RELEASE_INTAKE = [
    { key: "change", ask: "What changed, in one sentence a customer would say?", from: "release notes" },
    { key: "who", ask: "Who notices first (role, not persona name)?", from: "requirements doc" },
    { key: "before_after", ask: "What did they do before, and what do they do now?", from: "requirements doc, demo" },
    { key: "why_now", ask: "Why does this matter now?", from: "messaging doc, sales notes" },
    { key: "proof", ask: "What can we show: a number, a customer quote, a demo moment?", from: "beta feedback, analytics" },
    { key: "claim", ask: "The one claim we make, and its proof.", from: "product marketer" },
    { key: "not_claim", ask: "What we must not claim yet.", from: "product, legal" },
    { key: "tier", ask: "Big launch, feature, or quiet fix? (sets how many pieces get made)", from: "product marketer" },
];
// The model prompt that drafts a charter from sources. Every stance cites its evidence or is marked
// 'default'; code then runs charterGaps.
function charterPrompt(brand, sources) {
    return [
        `You set the editorial stance for ${brand}. From the sources below, write the charter as JSON.`,
        `<sources>\n${sources}\n</sources>`,
        `Rules:\n- forWho and notFor: specific people, not demographics alone.\n- 3 to 5 beliefs that would show up in everything ${brand} says.\n- 20 to 40 stances, one per question buyers actually ask (take the questions from the sources). Each position picks a side in one sentence; put the single condition that flips it in "unless".\n- "because" is a fact or the buyer's own words from the sources. Set source to "evidence" and list the evidence, or "default" if the sources don't decide it.\n- never: what ${brand} won't recommend, claim or do.\n- rivals: name when each is honestly the better pick.\n- Use only the sources. Invent nothing.`,
        `JSON shape: {"brand","forWho","notFor","beliefs":[],"stances":[{"key","topic","match":[],"position","because","unless","source","evidence":[]}],"never":[],"rivals":[{"name","whenTheyWin"}]}`,
    ].join("\n\n");
}
