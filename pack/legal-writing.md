# Human voice in a legal tool (NetDocuments ndMAX and the like)

The same pack (`prompt-pack.md`) works in a legal AI tool, with the changes below. This page holds no
firm or client material and was written from public product pages only. Anything specific to one
company (its sources, profile and outputs) lives in that company's own repo, never here.

## Where it goes in ndMAX (from NetDocuments' public pages, November 2026)
- **ndMAX App Builder:** make two apps, "Draft in our voice" (the writer prompt) and "Edit for voice"
  (the editor prompt), so the edit runs as a separate step with fresh context. Every Studio app can
  also be copied and customized the same way.
- **Prompt Generator** (in ndMAX Studio): paste the writer prompt as the task description to get a
  version in ndMAX's own prompt shape, then keep our rules and rubric in it word for word.
- **Legal AI Assistant:** for a one-off, paste the brief, the profile and Prompt 1, then Prompt 2 in a
  new conversation.
- **Voice profile and examples:** keep them as documents in a workspace the apps can read (a firm's
  best client letters, alerts and articles, with client details removed), so every app pulls the same ones.
- Check with the firm's ndMAX admin which models the apps run on. If two model families are on offer,
  draft with one and edit with the other.

## The charter and releases in a company
- **Charter:** product marketing drafts it once from the messaging doc, analyst briefings, sales call
  notes, win/loss notes and support themes (Prompt C in the pack), then leadership confirms the 3 to 5
  beliefs in one meeting. Keep it as a document both ndMAX apps read. Each blog post's position comes
  from the stance its question falls under.
- **Release materials:** a third app, "Release brief", fills the release intake from the requirements
  doc and release notes. The product marketer approves the claim and the "must not claim yet" line.
  Every release piece (notes, blog, email, enablement sheet, social) starts from that one approved brief.
- **Marketing pieces:** same charter. Reuse the release brief's approved claim; never let a piece
  invent a new one.

## What changes for legal writing
- **Commit, but keep the real qualifiers.** Lawyers equivocate for good reasons. The fix is the same
  shape: answer first ("Our view: you can terminate on 30 days' notice"), then the condition that
  could change it ("unless the 2019 amendment applies; we haven't seen it"). Strip hedges that aren't
  tied to a named fact; keep every one that is.
- **Never edit terms of art.** "May" vs "shall", "subject to", "notwithstanding", defined terms,
  citations and quoted contract language stay exactly as written. Add to the editor prompt:
  `Never change defined terms, citations, quotations, or modal verbs with legal meaning.`
- **Facts list is stricter.** The brief's facts are the only facts: no case, statute, date or figure
  from the model's memory. Add: `Flag any citation or fact not in the brief as [CHECK] instead of writing it.`
- **Channel notes for legal content:**
  - Client alert: what changed, who it affects, what to do by when, in the first three sentences.
  - Article or blog: the position in the first paragraph; one real (anonymized) example beats three abstractions.
  - Marketing PDF: lead each section with the outcome for the client, then the proof (matters, numbers, named practice areas).
  - Email to a client: the answer, the risk in one line, the next step and who owns it.
- **Extra tells common in legal and B2B drafts:** "navigate the complexities", "in an ever-changing
  regulatory landscape", "a trusted partner", "holistic approach", "comprehensive suite of solutions",
  "it is important to note that", "in today's legal landscape".

## Rubric, legal version
Use the seven lines from the pack. Change two:
- **True** also fails on any citation, case or statute not in the brief.
- **Commits** passes a qualifier only when it names the fact it depends on.
