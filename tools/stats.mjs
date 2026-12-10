#!/usr/bin/env node
// Progress per language.
//   node tools/stats.mjs            print the table
//   node tools/stats.mjs --write    also update the Languages table in README.md (between the languages:start/end markers)
//   node tools/stats.mjs --json     print JSON (for other tools)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePo, isTranslated } from './po.mjs';

export const DEFAULT_LIVE_AT = 70;

/** Per language: { code, native, short, status, total, translated, fuzzy, ai (fuzzy AI drafts), percent, liveAt, live, maintainers }.
 *  live = at least liveAt % of the texts are checked by a native speaker (one rule for every language — CI-145). */
export function collectStats(root) {
  const j = JSON.parse(fs.readFileSync(path.join(root, 'languages.json'), 'utf8'));
  const potPath = path.join(root, 'source', 'reachy.pot');
  const sourceIds = fs.existsSync(potPath)
    ? new Set(parsePo(fs.readFileSync(potPath, 'utf8')).entries.filter((e) => !e.obsolete).map((e) => e.msgctxt))
    : null;
  const liveAt = Number.isInteger(j.liveAt) ? j.liveAt : DEFAULT_LIVE_AT;
  return j.languages.map((l) => {
    const file = path.join(root, 'languages', l.code, 'reachy.po');
    let entries = [];
    if (fs.existsSync(file)) entries = parsePo(fs.readFileSync(file, 'utf8')).entries.filter((e) => !e.obsolete && (!sourceIds || sourceIds.has(e.msgctxt)));
    const total = sourceIds ? sourceIds.size : entries.length;
    const translated = entries.filter(isTranslated).length;
    const fuzzyEntries = entries.filter((e) => e.flags.includes('fuzzy') && e.msgstr.some((s) => s));
    const fuzzy = fuzzyEntries.length;
    const ai = fuzzyEntries.filter((e) => e.comments.some((c) => c.startsWith('ai'))).length;
    const percent = total ? Math.floor((translated / total) * 100) : 0;
    return { code: l.code, native: l.native, short: l.short, status: l.status, total, translated, fuzzy, ai,
      percent, liveAt, live: l.status === 'active' && total > 0 && percent >= liveAt, maintainers: l.maintainers };
  });
}

export function renderTable(rows) {
  const who = (m) => (m.length ? m.map((u) => `[@${u}](https://github.com/${u})`).join(', ') : '*looking for a maintainer*');
  const lines = [
    '| Language | Code | Checked | Needs review | In the app | Maintainers |',
    '|---|---|---|---|---|---|',
    '| English (source) | `en` | — | — | **Live** | Reachy team |',
    ...rows.map((r) => `| ${r.native} | \`${r.code}\` | ${r.total ? `${r.percent} % (${r.translated} / ${r.total})` : '—'} | ${r.total ? `${r.fuzzy}${r.ai ? ` (${r.ai} AI)` : ''}` : '—'} | ${r.status === 'planned' ? 'Planned' : r.live ? '**Live**' : `Coming soon (needs ${r.liveAt} %)`} | ${who(r.maintainers)} |`),
  ];
  return lines.join('\n');
}

export function updateReadme(text, table) {
  const re = /(<!-- languages:start[^>]*-->\n)[\s\S]*?(\n<!-- languages:end -->)/;
  if (!re.test(text)) throw new Error('README.md has no languages:start / languages:end markers');
  return text.replace(re, `$1${table}$2`);
}

function main(argv) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const rows = collectStats(root);
  if (argv.includes('--json')) { console.log(JSON.stringify(rows, null, 2)); return; }
  const table = renderTable(rows);
  console.log(table);
  if (argv.includes('--write')) {
    const p = path.join(root, 'README.md');
    fs.writeFileSync(p, updateReadme(fs.readFileSync(p, 'utf8'), table));
    console.log('✓ README.md updated');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
