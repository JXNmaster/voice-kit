-- Tables for the voice that learns (@jxnmaster/stack voice-store), in the app's own database
-- (D1 or a Durable Object's SQLite). One row per layer; one row per change, so every version can be
-- explained and undone. No message text from customers is kept here: notes are what the owner or a
-- teammate said about our own copy.

CREATE TABLE IF NOT EXISTS voice_layers (
  id          TEXT PRIMARY KEY,                -- the app's own id: "brand:storyline", "user:storyline/u_12"
  scope       TEXT NOT NULL CHECK (scope IN ('org', 'department', 'brand', 'persona', 'channel', 'user')),
  name        TEXT NOT NULL,
  parent      TEXT REFERENCES voice_layers (id) ON DELETE CASCADE,
  owner       TEXT,                            -- who approves guarded changes on this layer (an account id)
  doc         TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(doc)),
  version     INTEGER NOT NULL DEFAULT 0,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS voice_layers_parent ON voice_layers (parent);

CREATE TABLE IF NOT EXISTS voice_changes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  layer_id    TEXT NOT NULL REFERENCES voice_layers (id) ON DELETE CASCADE,
  version     INTEGER,                         -- the layer version this change made (NULL while held)
  kind        TEXT NOT NULL CHECK (kind IN ('word', 'stance', 'example', 'tone', 'structure', 'claim', 'undo', 'promote')),
  patches     TEXT NOT NULL CHECK (json_valid(patches)),
  summary     TEXT NOT NULL,
  note        TEXT NOT NULL,
  by_who      TEXT,
  status      TEXT NOT NULL CHECK (status IN ('applied', 'held', 'undone', 'reverted', 'declined')),
  why         TEXT,                            -- why it was reverted or held
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS voice_changes_layer ON voice_changes (layer_id, id);
