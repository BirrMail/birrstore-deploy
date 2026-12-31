#!/usr/bin/env node
/**
 * Cloudflare-deploy guard (ST-1, 22 Rojab 1448 AH). BismiLLAH.
 *
 * BirrStore NEVER deploys to Cloudflare: this check fails the build if any
 * Cloudflare deploy artifact (wrangler config, pages TOML, _routes.json, a CF
 * deploy script or a workers site manifest) appears anywhere in the repo. The
 * frontend is served by the same Node server as the API (single host).
 */
import { readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OFFENDERS = [
  ['wrangler.toml', 'Cloudflare Workers config'],
  ['wrangler.json', 'Cloudflare Workers config'],
  ['wrangler.jsonc', 'Cloudflare Workers config'],
  ['_routes.json', 'Cloudflare Pages routes artifact'],
  ['_headers', 'Cloudflare Pages headers artifact'],
  ['_redirects', 'Cloudflare Pages redirects artifact'],
];
const BAD_DIR = 'functions'; // Cloudflare Pages functions directory
const BAD_SCRIPT = /deploy[^/]*(cloudflare|cf[-_]?pages|cf[-_]?workers|wrangler)/i;
const BAD_REF = /wrangler (deploy|pages deploy)|cloudflare pages deploy|api\.cloudflare\.com/i;

let failures = 0;
const SELF = path.resolve(new URL(import.meta.url).pathname);

function walk(dir, depth = 0) {
  if (depth > 8) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    // the guard itself mentions Cloudflare patterns — never self-report
    if (full === SELF) continue;
    if (entry.isDirectory()) {
      if (entry.name === BAD_DIR) { console.error(`OFFENDER dir: ${full} (Cloudflare Pages functions)`); failures++; continue; }
      walk(full, depth + 1);
      continue;
    }
    for (const [name, why] of OFFENDERS) {
      if (entry.name === name) { console.error(`OFFENDER file: ${full} (${why})`); failures++; }
    }
    if (/\.(mjs|js|json|yml|yaml|toml|sh|md|html)$/.test(entry.name)) {
      let text = '';
      try { text = readFileSync(full, 'utf8'); } catch { continue; }
      if (BAD_REF.test(text)) { console.error(`OFFENDER ref: ${full} (Cloudflare deploy reference)`); failures++; }
      if (entry.name.endsWith('.yml') || entry.name.endsWith('.yaml')) {
        if (BAD_SCRIPT.test(entry.name)) { console.error(`OFFENDER script: ${full}`); failures++; }
      }
    }
  }
}

walk(ROOT);
const wf = path.join(ROOT, '.github', 'workflows');
if (existsSync(wf)) walk(wf, 0);

if (failures) {
  console.error(`ensure-no-cf: ${failures} Cloudflare deploy artifact(s) found — BirrStore must never deploy to Cloudflare.`);
  process.exit(2);
}
console.log('ensure-no-cf: clean — no Cloudflare deploy artifacts; frontend is served by the Node API host.');
