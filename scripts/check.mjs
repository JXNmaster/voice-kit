#!/usr/bin/env node
// Code's read of a draft: AI tells, and claims that aren't on the claims list. No AI, no network.
//   node scripts/check.mjs <draft.md|txt> [--claims claims.json] [--allow em_dash,...] [--json]
// Exit code 1 when anything must be fixed (a chat leftover, an unlisted claim), else 0.
import { readFileSync } from "node:fs";
import { voiceProblems } from "../engine/dist/voice.js";
import { claimProblems } from "../engine/dist/claims.js";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const file = args.find((a, i) => !a.startsWith("--") && !["--claims", "--allow"].includes(args[i - 1]));
if (!file) { console.error("Usage: node scripts/check.mjs <draft> [--claims claims.json] [--allow em_dash] [--json]"); process.exit(2); }

const text = readFileSync(file, "utf8").replace(/<[^>]+>/g, " ");
const allow = (opt("allow") ?? "").split(",").filter(Boolean);
const tells = voiceProblems(text, { allow });
const list = opt("claims") ? JSON.parse(readFileSync(opt("claims"), "utf8")) : { approved: [] };
const claims = claimProblems(text, list);

if (args.includes("--json")) console.log(JSON.stringify({ tells, claims }, null, 2));
else {
  for (const t of tells) console.log(`${t.level === "fail" ? "FIX " : "tell"}  ${t.why}: "${t.text}"\n      ${t.fix}`);
  for (const c of claims) console.log(`FIX   ${c.why} "${c.quote}"\n      ${c.fix}`);
  console.log(`${tells.length} tell(s), ${claims.length} claim problem(s).`);
}
process.exit(tells.some((t) => t.level === "fail") || claims.length ? 1 : 0);
