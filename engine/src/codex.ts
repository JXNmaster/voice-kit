// The copy codex (Ben, 2026-12-16): "follow best practices for website copy and marketing speech, so research those,
// build up a codex of examples ... and model your content on those." It came after a change reason on a customer's
// order page squeezed three buyer questions into three bare words ("Buyers check X, Y and Z before they pay") and
// claimed what buyers do with no source behind it. (The customer's product stays out of this file: their idea is theirs.)
//
// What the research says (sources in business-tester docs/voice/codex.md, all read 2026-12-16):
// - Short is good; cryptic is not. NN/g measured concise copy 58% more usable and scannable copy 47% more usable, and
//   in the same studies a link that said only "Next" left readers guessing what it meant. GOV.UK keeps sentences under
//   25 words and one idea each. Neither says to pack several ideas into one clause: brevity comes from cutting
//   filler, never from dropping the words that make an idea clear.
// - Phrases and fragments are normal in strong marketing copy (Stripe, Notion, Apple, Shopify heroes), each one a
//   whole idea a reader gets at once. Explanations, FAQ answers and reasons are written out in plain sentences.
// - Customers' own words beat ours (Copyhackers' voice-of-customer method), and claims need proof: NN/g's readers
//   distrusted "marketese" and trusted facts.
//
// The examples are short quotes from public pages, kept as a reference for how good copy is shaped, never to be
// reused word for word. Each says what it shows. The writer sees a few for its channel (`codexBlock`); the editor
// and the checks hold the line.

export type CodexContext = "hero" | "feature" | "faq" | "cta" | "reason" | "email" | "report";

export type CodexExample = {
  context: CodexContext;
  text: string; // the line as the page shows it
  source: string; // whose page
  url: string; // "" for a line written for the codex itself
  read: string; // when we read it (YYYY-MM-DD)
  shows: string; // the practice it demonstrates
};

const R = "2026-12-16";

export const CODEX: readonly CodexExample[] = [
  // Hero: a phrase or a short sentence that names the payoff. Fragments are fine when each is a whole idea.
  { context: "hero", text: "Financial infrastructure to grow your revenue.", source: "Stripe", url: "https://stripe.com", read: R, shows: "A noun phrase can be a headline: it names the thing and the payoff, no verb needed." },
  { context: "hero", text: "A shared brain for your team and agents.", source: "Notion", url: "https://www.notion.com", read: R, shows: "One image the reader gets at once, then the line under it explains it plainly." },
  { context: "hero", text: "Notion turns your team's knowledge into the context your AI is missing.", source: "Notion", url: "https://www.notion.com", read: R, shows: "The subline is a full sentence that says what the product does for whom." },
  { context: "hero", text: "Sell everywhere people shop. Online and in person. Across AI and on social. Locally and globally.", source: "Shopify", url: "https://www.shopify.com", read: R, shows: "Fragments that each carry one whole, concrete idea. Nothing for the reader to decode." },
  { context: "hero", text: "The largest display of any iPhone. Foldable. Posable. And durable.", source: "Apple", url: "https://www.apple.com/iphone/", read: R, shows: "Single-word fragments work when each word is a complete, self-evident claim about the product." },
  { context: "hero", text: "Manage any project, coordinate every team. Master your company with Basecamp.", source: "Basecamp", url: "https://basecamp.com", read: R, shows: "Short imperative lines that name the job the buyer is hiring the product for." },

  // Feature lines: what it does, then why that matters to the reader, in the reader's words.
  { context: "feature", text: "Reduce no-shows with personalized email and text reminders, and let invitees reschedule when needed without the back-and-forth.", source: "Calendly", url: "https://calendly.com", read: R, shows: "The outcome first, then how, with every item in the list spelled out as a real thing." },
  { context: "feature", text: "Collect payment when clients book with you, so you can get paid sooner and reduce no-shows.", source: "Calendly", url: "https://calendly.com", read: R, shows: "What it does, then \"so you can\" and the reason, in one plain sentence." },
  { context: "feature", text: "Focus on the conversation. Notetaker handles the notes.", source: "Calendly", url: "https://calendly.com", read: R, shows: "Two short sentences, each one idea: the reader's benefit, then what the product does." },
  { context: "feature", text: "Never wonder where you saw that stat. Your team's knowledge is just a search away.", source: "Notion", url: "https://www.notion.com", read: R, shows: "Starts from a moment the reader recognizes, then the payoff." },
  { context: "feature", text: "Three customers asked for the same thing, in three different places. Now you'll know.", source: "Notion", url: "https://www.notion.com", read: R, shows: "A concrete scene instead of an abstract benefit." },
  { context: "feature", text: "Create teamspaces that can't be seen or discovered by anyone except those you add. Great for sensitive information like company planning or performance reviews.", source: "Notion", url: "https://www.notion.com/pricing", read: R, shows: "The feature, then real examples of when you'd use it, written out." },

  // FAQ: answer first, then the detail. Plain sentences, the reader's question in the reader's words.
  { context: "faq", text: "Q: Can I use my own domain name with Shopify? A: Yes. You can use a domain you already own, or buy a new one.", source: "Shopify", url: "https://www.shopify.com/pricing", read: R, shows: "The question as a buyer would ask it, then yes or no first, then the options." },
  { context: "faq", text: "Q: What happens at the end of my trial? A: At the end of your 14-day trial, you'll automatically be downgraded to the Free tier and you'll be able to continue to use Calendly as long as you'd like.", source: "Calendly", url: "https://calendly.com/pricing", read: R, shows: "Answers the worry behind the question (will I be charged?) with the exact outcome." },
  { context: "faq", text: "Archived or deleted projects don't count against your total. You could have dozens of projects, but only 3 can be active at once.", source: "Basecamp", url: "https://basecamp.com/pricing", read: R, shows: "The rule, then a worked example so nobody has to guess what it means." },
  { context: "faq", text: "With Basecamp, cancellation is entirely self-serve, no questions asked, no retention specialists trying to talk you out of it.", source: "Basecamp", url: "https://basecamp.com/pricing", read: R, shows: "Names the fear (being talked out of cancelling) and answers it directly." },

  // CTA: the action, plus the one fact that lowers the risk of pressing it.
  { context: "cta", text: "Get started for free", source: "Calendly", url: "https://calendly.com", read: R, shows: "Verb first, and the risk-reducer (free) in the button itself." },
  { context: "cta", text: "Sign up with email • No credit card required", source: "Calendly", url: "https://calendly.com", read: R, shows: "The line under the button answers the next worry before it's asked." },
  { context: "cta", text: "Try it all, risk free.", source: "Basecamp", url: "https://basecamp.com/pricing", read: R, shows: "Short, plain, and it says what you get." },

  // Reasons: why something matters or why we changed it. The principle, then the real details, written out.
  { context: "reason", text: "The trip summary is the last thing a rider sees, and right now it's the screen that sends the most people to support. They can't tell why the fare changed, the receipt crawls on a bad connection, and there's no obvious way to flag a problem.", source: "Linear (sample project on its home page)", url: "https://linear.app", read: R, shows: "The problem and its evidence, then each user question spelled out as the user would have it. No bare-word lists." },
  { context: "reason", text: "Unfortunately, most project management systems are bloated, complicated, and confusing. And software that's hard to use doesn't get used.", source: "Basecamp", url: "https://basecamp.com", read: R, shows: "States the principle plainly, as a belief, without pretending to cite a study." },
  { context: "reason", text: "It's important to answer the questions people are likely to have right on the page, because anyone who leaves to look for an answer is less likely to come back and sign up. So the page now answers questions like what a week of meals costs, whether there are vegetarian and gluten-free options, how many people each box feeds, and when the first box arrives.", source: "House example, approved by the owner as the voice for all content (2026-12-16); product details swapped for a generic one", url: "", read: R, shows: "The principle first, then each question written out the way a buyer would ask it. A list is fine here because every item is a whole question, not a bare topic word." },

  // Email and confirmations: what happened, what happens next, in the voice of a person.
  { context: "email", text: "Thanks! You're in. Look out for our latest newsletter in the next few weeks.", source: "Basecamp", url: "https://basecamp.com", read: R, shows: "Confirms, then sets the expectation for what comes next and when." },
  { context: "email", text: "We'll share product updates, thoughts, new releases, and other tidbits we think you'll find interesting.", source: "Basecamp", url: "https://basecamp.com", read: R, shows: "A list is fine when every item is a recognizable thing, not shorthand for a question." },
  { context: "email", text: "If you ever decide that Shopify isn't the best commerce platform for your business, simply cancel your account.", source: "Shopify", url: "https://www.shopify.com/pricing", read: R, shows: "Plain, generous wording for an awkward moment." },

  // Reports and updates: what changed and what it means, each line one change.
  { context: "report", text: "You can now limit Linear's MCP connection to specific teams, giving AI tools access to only the team data they need.", source: "Linear changelog", url: "https://linear.app/changelog", read: R, shows: "What changed, then why it matters, in one sentence a reader can act on." },
  { context: "report", text: "You can now bring your own key to Linear's cloud coding agent and use your existing provider credits and negotiated rates.", source: "Linear changelog", url: "https://linear.app/changelog", read: R, shows: "Names who benefits and how, with no shorthand." },
];

// Our own lines that broke the standard, with the rewrite. The writer never sees these (naming a bad pattern invites
// it); the editor and the tests do.
export const CODEX_MISSES: readonly { context: CodexContext; before: string; after: string; why: string }[] = [
  {
    context: "reason",
    before: "Buyers check prices, diets and portions before they pay, and answers on the page keep them there.",
    after: "It's important to answer the questions people are likely to have right on the page, because anyone who leaves to look for an answer is less likely to come back and sign up. So the page now answers questions like what a week of meals costs, whether there are vegetarian and gluten-free options, and how many people each box feeds.",
    why: "Three questions were squeezed into three bare words, and the line claimed what buyers do with no source. The rewrite states the principle and spells out each question. (The real line was about a customer's product; this one has the same shape.)",
  },
];

// The examples for one channel of the voice system (voice.ts `Channel`), for the writer's prompt.
const FOR_CHANNEL: Record<string, readonly CodexContext[]> = {
  headline: ["hero"],
  page: ["hero", "feature", "faq", "cta"],
  ad: ["hero", "feature"],
  social: ["feature", "hero"],
  caption: ["feature"],
  email: ["email", "faq"],
  blog: ["reason", "feature"],
  pdf: ["reason", "report"],
  reply: ["faq", "email"],
  reason: ["reason"],
  report: ["report", "reason"],
};

export function codexFor(contextOrChannel: string, n = 4): CodexExample[] {
  const contexts = FOR_CHANNEL[contextOrChannel] ?? [contextOrChannel as CodexContext];
  const out: CodexExample[] = [];
  // Round-robin across the contexts so a page brief sees a hero, a feature line and an FAQ answer, not four heroes.
  for (let i = 0; out.length < n; i++) {
    let added = false;
    for (const c of contexts) {
      const hit = CODEX.filter((e) => e.context === c)[i];
      if (hit && out.length < n) {
        out.push(hit);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
}

// A block for a writer's prompt: how strong websites shape this kind of copy. Never copy their words.
export function codexBlock(contextOrChannel: string, n = 4): string {
  const xs = codexFor(contextOrChannel, n);
  if (!xs.length) return "";
  return [
    `<reference_copy>`,
    `How strong websites write this kind of copy. Match how clear and concrete these are; never reuse their words.`,
    ...xs.map((x) => `<line source="${x.source}">${x.text}</line>\n<what_it_shows>${x.shows}</what_it_shows>`),
    `</reference_copy>`,
  ].join("\n");
}
