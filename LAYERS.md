# Layers: how one voice serves a company, its teams and each person

A voice is a chain of layers, top to bottom: **org, department, brand, persona, channel, user**.
Each layer holds only what it changes. A writer reads the merged chain. The same rules run in code
in `engine/` (`mergeLayers`, `voiceStore`; the same code ships as `@jxnmaster/stack`), so a tool using the package and a session using
this kit get the same answer.

## A layer file (`voice/layers/<scope>-<name>.json`)
```json
{
  "id": "department:pmm", "scope": "department", "name": "Product marketing", "parent": "org:acme",
  "owner": "who approves claims and money changes here",
  "version": 3,
  "doc": {
    "voice": "who is talking, to whom, how (optional)",
    "reader": "who reads it (optional)",
    "pairs": [{ "is": "direct", "isNot": "blunt" }],
    "say": ["words buyers use"],
    "avoid": ["words this voice never uses"],
    "samples": ["real examples in this voice"],
    "stances": [{ "key": "", "topic": "", "match": [], "position": "", "because": "", "unless": "", "source": "evidence|owner|rule|default", "evidence": [] }],
    "never": ["what we never recommend, claim or do"],
    "tone": ["Shorter sentences."],
    "structure": ["Lead with what changed."],
    "claims": [{ "id": "", "text": "", "match": [], "source": "", "expires": "YYYY-MM-DD" }],
    "notClaim": ["phrases we may not claim"]
  }
}
```

## Merging
- `voice` and `reader`: the lowest layer that sets one wins.
- `pairs`, `say`, `tone`, `structure`: added together, top to bottom.
- `samples`: the most specific layer's first, 5 at most.
- `stances`: a lower layer's stance replaces an upper one with the same `key`.
- **Stricter wins:** `avoid`, `never` and `notClaim` only grow. A word an upper layer avoids can't be
  a `say` word below it, and a `notClaim` line removes any claim it names.
- `claims` come only from a brand or org layer, approved by its owner.

## Feedback ("I don't like this")
1. Sort the note into one kind: **word** (a quoted word to avoid, or "say X instead of Y"),
   **tone** ("too salesy"), **structure** ("too long", "lead with the price"), **example** ("more
   like this"), **stance** ("we believe", "we'd never recommend") or **claim** ("we can't say that
   number").
2. Change the narrowest layer: the person who said it. Claims go to the nearest brand or org layer.
3. Claims, and anything about money, legal or safety, wait for that layer's owner. Everything else
   applies now as a new version.
4. Re-score the proof set. If any score drops, put it back and say so.
5. Reply in one line: "Learned. Updated your voice: never 'elevate'. Version 4. Say 'undo 12' to put
   it back."
6. When 3 or more people under one layer make the same change, it moves up to that layer.
   Examples and claims never move up this way.

## Opinions (kit 1.4.0)

A stance can be one person's opinion: add `tags` (what it's about), `strength` (firm or leaning) and
`said` (their own words, copied exactly, with where they said it). Opinions sit on the person's layer
and win over a brand's stance on the same question (`charterWith`). To find them in what someone wrote,
use `opinionMinePrompt`, then keep only what `parseMinedOpinions` returns: an opinion with no quote
found word for word in the source is dropped. Only ever the person's own words, never anyone else's.
