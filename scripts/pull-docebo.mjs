#!/usr/bin/env node
// Pull Docebo's course catalog (names, descriptions, types, categories) into Markdown for voice
// research. Course CONTENT ONLY: it never asks for users, enrollments, completions or scores.
// Lesson contents (learning objects) come through the Docebo MCP in the kickoff prompt instead,
// because that's the route your work environment already has signed in.
// Node 18+, no installs.
//
//   DOCEBO_URL=https://<yoursubdomain>.docebosaas.com DOCEBO_TOKEN=<bearer token> node pull-docebo.mjs --out voice-sources/docebo
//
// DOCEBO_TOKEN: an OAuth2 access token from your Docebo API app (Settings > API and SSO); tokens
// last about an hour. The token is read from the environment and never written to disk.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE = (process.env.DOCEBO_URL ?? "").replace(/\/$/, "");
const TOKEN = process.env.DOCEBO_TOKEN ?? "";
if (!BASE || !TOKEN) { console.error("Set DOCEBO_URL and DOCEBO_TOKEN (see the top of this file)."); process.exit(1); }
const args = process.argv.slice(2);
const OUT = (() => { const i = args.indexOf("--out"); return i >= 0 ? args[i + 1] : "voice-sources/docebo"; })();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path) {
  const res = await fetch(`${BASE}${path}`, { headers: { authorization: `Bearer ${TOKEN}`, accept: "application/json" } });
  if (res.status === 401) throw new Error("401: the token is missing or expired (they last about an hour).");
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}
const text = (html) => String(html ?? "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<\/(p|div|li|h[1-6])>/gi, "\n").replace(/<li\b[^>]*>/gi, "- ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\n{3,}/g, "\n\n").trim();
// Only course fields; anything about people is dropped even if the API returns it.
const KEEP = ["id", "id_course", "name", "code", "description", "short_description", "type", "course_type", "category", "language", "lang_code", "duration", "date_last_updated", "created_on", "slug_name", "skills", "tags"];
const pick = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => KEEP.includes(k)));

await mkdir(OUT, { recursive: true });
const courses = [];
for (let page = 1; page < 500; page++) {
  const body = await api(`/learn/v1/courses?page=${page}&page_size=200`);
  const items = body?.data?.items ?? [];
  courses.push(...items);
  console.log(`page ${page}: ${items.length} courses`);
  if (!items.length || body?.data?.has_more_data === false) break;
  await sleep(500);
}
const rows = ['"id","name","type","file"'];
for (const c of courses) {
  const id = c.id ?? c.id_course;
  let detail = c;
  try { detail = { ...c, ...((await api(`/learn/v1/courses/${id}`))?.data ?? {}) }; } catch (e) { console.warn(`detail ${id}: ${e.message}`); }
  const k = pick(detail);
  const file = `course-${id}.md`;
  const cat = typeof k.category === "object" ? k.category?.name ?? "" : k.category ?? "";
  await writeFile(join(OUT, file), `---\nid: ${id}\nname: ${JSON.stringify(k.name ?? "")}\ntype: ${k.type ?? k.course_type ?? ""}\ncategory: ${JSON.stringify(cat)}\nlanguage: ${k.language ?? k.lang_code ?? ""}\nupdated: ${k.date_last_updated ?? ""}\n---\n\n# ${k.name ?? ""}\n\n${text(k.description || k.short_description)}\n`);
  rows.push([id, k.name ?? "", k.type ?? k.course_type ?? "", file].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
  await sleep(300);
}
await writeFile(join(OUT, "index.csv"), rows.join("\n") + "\n");
console.log(`Done: ${courses.length} courses in ${OUT}`);
