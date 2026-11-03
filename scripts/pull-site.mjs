#!/usr/bin/env node
// Pull a public website's pages (blog, product, resources) into Markdown files for voice research.
// Polite by default: follows robots.txt, reads the sitemap, one request a second, a page cap.
// Node 18+ only, no installs.
//
//   node pull-site.mjs https://www.example.com --max 600 --out voice-sources/site
//
// Output: one .md per page (front matter: url, title, description, published) and index.csv.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const args = process.argv.slice(2);
const base = args.find((a) => /^https?:\/\//.test(a));
if (!base) { console.error("Usage: node pull-site.mjs https://www.example.com [--max 600] [--out dir] [--only /blog/]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const MAX = Number(opt("--max", 600));
const OUT = opt("--out", "voice-sources/site");
const ONLY = opt("--only", ""); // optional path prefix, e.g. /blog/
const DELAY_MS = 1000;
const UA = "voice-kit/1.0 (internal brand voice research; low rate)";
const origin = new URL(base).origin;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/xml;q=0.9,*/*;q=0.8" }, redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

// robots.txt: Disallow rules for "*" and any Sitemap lines.
async function robots() {
  const rules = { disallow: [], allow: [], sitemaps: [] };
  try {
    const txt = await get(`${origin}/robots.txt`);
    let applies = false;
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.replace(/#.*/, "").trim();
      const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
      if (!m) continue;
      const [, key, val] = m; const k = key.toLowerCase();
      if (k === "sitemap") rules.sitemaps.push(val.trim());
      else if (k === "user-agent") applies = val.trim() === "*";
      else if (applies && k === "disallow" && val.trim()) rules.disallow.push(val.trim());
      else if (applies && k === "allow" && val.trim()) rules.allow.push(val.trim());
    }
  } catch { /* no robots.txt: nothing disallowed */ }
  return rules;
}
const toRe = (p) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
function allowed(path, r) {
  const hit = (list) => list.filter((p) => toRe(p).test(path)).reduce((n, p) => Math.max(n, p.length), -1);
  return hit(r.allow) >= hit(r.disallow);
}

async function sitemapUrls(start) {
  const seen = new Set(); const pages = new Set(); const queue = [...start];
  while (queue.length && pages.size < MAX * 3) {
    const sm = queue.shift(); if (seen.has(sm)) continue; seen.add(sm);
    let xml; try { xml = await get(sm); } catch (e) { console.warn(`skip sitemap ${sm}: ${e.message}`); continue; }
    const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
    if (/<sitemapindex/i.test(xml)) queue.push(...locs); else locs.forEach((l) => pages.add(l));
    await sleep(DELAY_MS);
  }
  return [...pages];
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', mdash: "-", ndash: "-", hellip: "..." };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m);
const meta = (html, name) => decode(html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i"))?.[1] ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${name}["']`, "i"))?.[1] ?? "");

function toMarkdown(html) {
  let body = html.match(/<article\b[\s\S]*?<\/article>/i)?.[0] ?? html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<body\b[\s\S]*?<\/body>/i)?.[0] ?? html;
  body = body.replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  body = body
    .replace(/<\/?(a|span|strong|em|b|i|u|code|small|sup|sub|abbr|mark)\b[^>]*>/gi, "")
    .replace(/<h1\b[^>]*>/gi, "\n\n# ").replace(/<h2\b[^>]*>/gi, "\n\n## ").replace(/<h3\b[^>]*>/gi, "\n\n### ").replace(/<h[4-6]\b[^>]*>/gi, "\n\n#### ")
    .replace(/<li\b[^>]*>/gi, "\n- ").replace(/<(p|div|section|br|tr|blockquote)\b[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ");
  return decode(body).split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const slug = (u) => (new URL(u).pathname.replace(/^\/|\/$/g, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "home").slice(0, 120);
const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;

const r = await robots();
const start = r.sitemaps.length ? r.sitemaps : [`${origin}/sitemap.xml`];
let urls = (await sitemapUrls(start)).filter((u) => { try { return new URL(u).origin === origin; } catch { return false; } });
if (ONLY) urls = urls.filter((u) => new URL(u).pathname.startsWith(ONLY));
urls = urls.filter((u) => allowed(new URL(u).pathname, r)).slice(0, MAX);
console.log(`${urls.length} pages to pull from ${origin} (robots.txt respected, 1 a second)`);
await mkdir(OUT, { recursive: true });
const rows = [["url", "title", "published", "words", "file"].map(csv).join(",")];
for (const [i, u] of urls.entries()) {
  try {
    const html = await get(u);
    const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "");
    const md = toMarkdown(html);
    const file = `${String(i + 1).padStart(4, "0")}-${slug(u)}.md`;
    const fm = `---\nurl: ${u}\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(meta(html, "description") || meta(html, "og:description"))}\npublished: ${meta(html, "article:published_time") || ""}\n---\n\n`;
    await writeFile(join(OUT, file), fm + md + "\n");
    rows.push([u, title, meta(html, "article:published_time"), md.split(/\s+/).length, file].map(csv).join(","));
    if ((i + 1) % 25 === 0) console.log(`  ${i + 1}/${urls.length}`);
  } catch (e) { console.warn(`skip ${u}: ${e.message}`); }
  await sleep(DELAY_MS);
}
await writeFile(join(OUT, "index.csv"), rows.join("\n") + "\n");
console.log(`Done: ${rows.length - 1} pages in ${OUT}`);
