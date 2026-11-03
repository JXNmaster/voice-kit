// The voice that learns, kept in the app's own database (tables: sql/voice.sql). The app passes
// its SQL runner; nothing leaves the app. Rules and the plan in words: learn.ts.

import { applyPatches, invert, layerLabel, mergeLayers, promotions, readFeedback, targetLayer } from "./learn.js";
import type { FeedbackKind, Layer, LayerDoc, Merged, Patch, Reading, Scope } from "./learn.js";

// The same shape as @jxnmaster/ops `Sql` (d1() and durableObjectSql() both fit).
export type VoiceSql = {
  first<T>(query: string, ...args: unknown[]): Promise<T | null>;
  all<T>(query: string, ...args: unknown[]): Promise<T[]>;
  run(query: string, ...args: unknown[]): Promise<{ changes: number }>;
};

// The app's proof set: draft its golden pieces with each profile and score them on the rubric.
// Any score that drops means the change is put back.
export type GoldenCheck = (before: Merged, after: Merged) => Promise<{ before: Record<string, number>; after: Record<string, number> } | null>;

export type Change = { id: number; layer: string; version: number | null; kind: FeedbackKind | "undo" | "promote"; patches: Patch[]; summary: string; note: string; by: string | null; status: "applied" | "held" | "undone" | "reverted" | "declined"; why: string | null; at: string };

export type LearnResult =
  | { status: "applied"; change: number; layer: string; version: number; message: string }
  | { status: "held"; change: number; layer: string; message: string }
  | { status: "reverted"; change: number; layer: string; message: string; dropped: string[] }
  | { status: "unclear" | "unchanged"; message: string };

type Row = { id: string; scope: Scope; name: string; parent: string | null; owner: string | null; doc: string; version: number };
type ChangeRow = { id: number; layer_id: string; version: number | null; kind: Change["kind"]; patches: string; summary: string; note: string; by_who: string | null; status: Change["status"]; why: string | null; created_at: string };

const toLayer = (r: Row): Layer => ({ ...r, doc: JSON.parse(r.doc) as LayerDoc });
const toChange = (r: ChangeRow): Change => ({ id: r.id, layer: r.layer_id, version: r.version, kind: r.kind, patches: JSON.parse(r.patches), summary: r.summary, note: r.note, by: r.by_who, status: r.status, why: r.why, at: r.created_at });
const MAX_DEPTH = 8;

export function voiceStore(sql: VoiceSql) {
  const layer = async (id: string) => {
    const r = await sql.first<Row>("SELECT id, scope, name, parent, owner, doc, version FROM voice_layers WHERE id = ?", id);
    return r ? toLayer(r) : null;
  };

  // Top (org) to the named layer.
  const chain = async (id: string): Promise<Layer[]> => {
    const out: Layer[] = [];
    for (let at: string | null = id; at && out.length < MAX_DEPTH; ) {
      const l = await layer(at);
      if (!l) break;
      out.unshift(l);
      at = l.parent;
    }
    return out;
  };

  const save = async (l: Layer, doc: LayerDoc): Promise<number | null> => {
    const r = await sql.run("UPDATE voice_layers SET doc = ?, version = version + 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND version = ?", JSON.stringify(doc), l.id, l.version);
    return r.changes ? l.version + 1 : null; // null: someone changed it first
  };

  const record = async (c: Omit<Change, "id" | "at">): Promise<number> => {
    const r = await sql.first<{ id: number }>(
      "INSERT INTO voice_changes (layer_id, version, kind, patches, summary, note, by_who, status, why) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
      c.layer, c.version, c.kind, JSON.stringify(c.patches), c.summary, c.note, c.by, c.status, c.why,
    );
    return r!.id;
  };

  // Apply patches to one layer as a new version; retries once if another change landed first.
  const commit = async (layerId: string, patches: readonly Patch[]): Promise<{ l: Layer; version: number; applied: Patch[] } | null> => {
    for (let i = 0; i < 2; i++) {
      const l = await layer(layerId);
      if (!l) return null;
      const { doc, applied } = applyPatches(l.doc, patches);
      if (!applied.length) return { l, version: l.version, applied };
      const v = await save(l, doc);
      if (v !== null) return { l, version: v, applied };
    }
    return null;
  };

  return {
    layer,
    chain,

    // Create or rename a layer (never touches its doc or version).
    async upsertLayer(l: { id: string; scope: Scope; name: string; parent?: string | null; owner?: string | null; doc?: LayerDoc }): Promise<void> {
      await sql.run(
        "INSERT INTO voice_layers (id, scope, name, parent, owner, doc) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, parent = excluded.parent, owner = excluded.owner",
        l.id, l.scope, l.name, l.parent ?? null, l.owner ?? null, JSON.stringify(l.doc ?? {}),
      );
    },

    async merged(id: string): Promise<Merged> {
      return mergeLayers(await chain(id));
    },

    // "I don't like this." `at` is the speaker's own (narrowest) layer. Pass `reading` when the
    // model read the note (parseReading), and `check` to re-score the proof set.
    async learn(at: string, input: { note: string; piece?: string; by?: string; reading?: Reading | null; check?: GoldenCheck }): Promise<LearnResult> {
      const r = input.reading ?? readFeedback(input.note, input.piece);
      if (!r) return { status: "unclear", message: "Tell me what to change: a word, the tone, an example to keep, or what we think about something." };
      const c = await chain(at);
      if (!c.length) return { status: "unclear", message: "That voice doesn't exist yet." };
      const target = targetLayer(c, r);
      const base = { layer: target.id, kind: r.kind, patches: r.patches, summary: r.summary, note: input.note.slice(0, 2000), by: input.by ?? null };
      // Guarded notes always wait for an explicit decide(), even from the owner: a second step.
      if (r.guarded) {
        const id = await record({ ...base, version: null, status: "held", why: "Claims, money, legal and safety changes need the owner." });
        return { status: "held", change: id, layer: target.id, message: `Saved for ${target.owner ? "the owner" : "whoever owns " + layerLabel(target)} to approve, because it touches claims, money, legal or safety. Nothing changed yet.` };
      }
      const before = mergeLayers(c);
      const done = await commit(target.id, r.patches);
      if (!done) return { status: "unclear", message: "Couldn't save that just now. Try again." };
      if (!done.applied.length) return { status: "unchanged", message: `Already part of ${layerLabel(target)}.` };
      const id = await record({ ...base, patches: done.applied, version: done.version, status: "applied", why: null });
      if (input.check) {
        const s = await input.check(before, mergeLayers(await chain(at)));
        const dropped = s ? Object.keys(s.before).filter((k) => (s.after[k] ?? 0) < s.before[k]) : [];
        if (dropped.length) {
          await commit(target.id, invert(done.applied));
          await sql.run("UPDATE voice_changes SET status = 'reverted', why = ? WHERE id = ?", `Proof set got worse on: ${dropped.join(", ")}`, id);
          return { status: "reverted", change: id, layer: target.id, dropped, message: `I tried it, but the test pieces scored worse on ${dropped.join(", ")}, so I put it back. Say more about what you want?` };
        }
      }
      return { status: "applied", change: id, layer: target.id, version: done.version, message: `Learned. Updated ${layerLabel(target)}: ${r.summary}. Version ${done.version}. Say "undo ${id}" to put it back.` };
    },

    // Put one applied change back (exactly its own patches, even after later changes).
    async undo(changeId: number, by?: string): Promise<LearnResult> {
      const row = await sql.first<ChangeRow>("SELECT * FROM voice_changes WHERE id = ?", changeId);
      if (!row || row.status !== "applied") return { status: "unchanged", message: "Nothing to undo there." };
      const ch = toChange(row);
      const done = await commit(ch.layer, invert(ch.patches));
      if (!done) return { status: "unclear", message: "Couldn't undo that just now. Try again." };
      await sql.run("UPDATE voice_changes SET status = 'undone' WHERE id = ?", changeId);
      const id = await record({ layer: ch.layer, version: done.version, kind: "undo", patches: done.applied, summary: `undid #${changeId}: ${ch.summary}`, note: `undo ${changeId}`, by: by ?? null, status: "applied", why: null });
      return { status: "applied", change: id, layer: ch.layer, version: done.version, message: `Put back: ${ch.summary}. Version ${done.version}.` };
    },

    // The owner says yes or no to a held change.
    async decide(changeId: number, yes: boolean, by: string): Promise<LearnResult> {
      const row = await sql.first<ChangeRow>("SELECT * FROM voice_changes WHERE id = ? AND status = 'held'", changeId);
      if (!row) return { status: "unchanged", message: "That change isn't waiting." };
      const l = await layer(row.layer_id);
      if (l?.owner && l.owner !== by) return { status: "unchanged", message: "Only this voice's owner can decide that." };
      if (!yes) {
        await sql.run("UPDATE voice_changes SET status = 'declined', why = ? WHERE id = ?", `declined by ${by}`, changeId);
        return { status: "unchanged", message: "Left it as it was." };
      }
      const done = await commit(row.layer_id, JSON.parse(row.patches));
      if (!done) return { status: "unclear", message: "Couldn't save that just now. Try again." };
      await sql.run("UPDATE voice_changes SET status = 'applied', version = ?, patches = ? WHERE id = ?", done.version, JSON.stringify(done.applied), changeId);
      return { status: "applied", change: changeId, layer: row.layer_id, version: done.version, message: `Approved: ${row.summary}. Version ${done.version}.` };
    },

    async history(layerIds: string[], limit = 20): Promise<Change[]> {
      if (!layerIds.length) return [];
      const rows = await sql.all<ChangeRow>(`SELECT * FROM voice_changes WHERE layer_id IN (${layerIds.map(() => "?").join(", ")}) ORDER BY id DESC LIMIT ?`, ...layerIds, Math.min(limit, 100));
      return rows.map(toChange);
    },

    async held(layerId: string): Promise<Change[]> {
      return (await sql.all<ChangeRow>("SELECT * FROM voice_changes WHERE layer_id = ? AND status = 'held' ORDER BY id", layerId)).map(toChange);
    },

    // The same change from PROMOTE_AT or more of a layer's children moves up to it. Run daily.
    async promote(parentId: string): Promise<LearnResult> {
      const rows = await sql.all<ChangeRow>(
        "SELECT c.* FROM voice_changes c JOIN voice_layers l ON l.id = c.layer_id WHERE l.parent = ? AND c.status = 'applied' AND c.kind NOT IN ('undo', 'promote')",
        parentId,
      );
      const up = promotions(rows.map((r) => ({ layer: r.layer_id, kind: r.kind as FeedbackKind, patches: JSON.parse(r.patches) as Patch[] })));
      if (!up.length) return { status: "unchanged", message: "Nothing shared enough to move up." };
      const done = await commit(parentId, up);
      if (!done || !done.applied.length) return { status: "unchanged", message: "Already there." };
      const id = await record({ layer: parentId, version: done.version, kind: "promote", patches: done.applied, summary: `moved up ${done.applied.length} change(s) that several people made`, note: "promotion", by: null, status: "applied", why: null });
      return { status: "applied", change: id, layer: parentId, version: done.version, message: `Moved up ${done.applied.length} change(s) to ${layerLabel(done.l)}. Version ${done.version}.` };
    },
  };
}

export type VoiceStore = ReturnType<typeof voiceStore>;
