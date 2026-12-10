#!/usr/bin/env node
// The check every pull request runs. Plain Node (20+), no packages.
//
//   node tools/check.mjs                      check every language
//   node tools/check.mjs --lang ru            check one language
//   node tools/check.mjs --base origin/main   also: only allowed files changed, English unchanged vs base,
//                                             and list the sensitive texts this change touches
//        [--allow-any-path]                   core-team pull requests may change any file
//        [--sensitive-out file.json]          write the touched sensitive text ids (for the two-approval check)
//        [--root <folder>]                    check another checkout (CI: the base branch's checker on the PR's files)
//
// Exit 1 on any error (❌). Warnings (⚠️) never fail. Rules and why: CONTRIBUTING.md → "What the checks look at".
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parsePo, isTranslated, nplurals } from './po.mjs';

// CI-145 step 1 of 2: 'active' (live / coming soon counted from the checked texts) is accepted next to the old
// 'testing' / 'live', so languages.json can switch in step 2 while main's checker judges it. Step 2 drops the old ones.
const STATUSES = new Set(['planned', 'testing', 'live', 'active']);
const CODE_RE = /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2}|-\d{3})?$/;
const PLACEHOLDER_RE = /\{([A-Za-z0-9_]+)\}/g;
const LINK_RE = /(https?:\/\/|www\.|[\w.+-]+@[\w-]+\.[\w.]+)/i;
const HTML_RE = /<\/?[a-z][^>]*>/i;
const KEEP_WORDS = ['Reachy', 'NYC', '311', 'QR', 'VIN', 'OBD', 'Premium'];
const ALLOWED_PATHS = [/^languages\/[^/]+\/reachy\.po$/, /^glossary\/[^/]+\.md$/];

const placeholders = (s) => new Set([...String(s).matchAll(PLACEHOLDER_RE)].map((m) => m[1]));
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

/**
 * Check a repository folder. Returns { errors, warnings, sensitive, stats }.
 * errors / warnings: [{ file, line, message }]. sensitive: text ids changed vs base that need two approvals.
 * opts: { lang, base (git ref), allowAnyPath, git (function(args) → stdout, for tests) }
 */
export function checkRepo(root, opts = {}) {
  const errors = [];
  const warnings = [];
  const err = (file, line, message) => errors.push({ file, line, message });
  const warn = (file, line, message) => warnings.push({ file, line, message });
  const git = opts.git ?? ((args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));

  // languages.json
  let langs = [];
  const langFile = 'languages.json';
  try {
    const j = readJson(path.join(root, langFile));
    if (!Array.isArray(j.languages)) throw new Error('"languages" must be a list');
    if (j.liveAt !== undefined && !(Number.isInteger(j.liveAt) && j.liveAt >= 1 && j.liveAt <= 100)) err(langFile, 0, 'liveAt must be a whole number from 1 to 100 (the % of checked texts that makes a language live)');
    const seen = new Set();
    for (const l of j.languages) {
      const where = `language "${l.code ?? '?'}"`;
      if (!CODE_RE.test(l.code ?? '')) err(langFile, 0, `${where}: code must look like ru, pt-BR or zh-Hans`);
      if (seen.has(l.code)) err(langFile, 0, `${where}: listed twice`);
      seen.add(l.code);
      if (!l.name || !l.native) err(langFile, 0, `${where}: needs "name" and "native"`);
      if (!STATUSES.has(l.status)) err(langFile, 0, `${where}: status must be planned or active (testing / live still accepted until step 2)`);
      if (l.short !== undefined && (typeof l.short !== 'string' || !l.short.trim() || l.short.length > 6)) err(langFile, 0, `${where}: "short" must be 1–6 characters, e.g. "RU"`);
      if (l.icon !== undefined && typeof l.icon !== 'string') err(langFile, 0, `${where}: icon must be a name (text)`);
      if (!Array.isArray(l.plurals) || !l.plurals.length) err(langFile, 0, `${where}: needs "plurals" (CLDR categories)`);
      else if (nplurals(l.pluralForms) !== l.plurals.length) err(langFile, 0, `${where}: pluralForms says ${nplurals(l.pluralForms)} forms, plurals lists ${l.plurals.length}`);
      if (!Array.isArray(l.maintainers) || !Array.isArray(l.reviewers)) err(langFile, 0, `${where}: needs "maintainers" and "reviewers" lists`);
      if (l.fallback !== undefined && l.fallback !== 'english' && l.fallback !== 'ai') err(langFile, 0, `${where}: fallback must be "english" or "ai" (what the app shows for a text nobody checked yet)`);
    }
    langs = j.languages;
  } catch (e) {
    err(langFile, 0, `can't read: ${e.message}`);
  }
  const byCode = new Map(langs.map((l) => [l.code, l]));

  // folders under languages/ must be registered
  const langDir = path.join(root, 'languages');
  const dirs = fs.existsSync(langDir) ? fs.readdirSync(langDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
  for (const d of dirs) if (!byCode.has(d)) err(`languages/${d}`, 0, `folder "${d}" is not in languages.json`);
  for (const l of langs) if (l.status !== 'planned' && !dirs.includes(l.code)) err(langFile, 0, `language "${l.code}" is ${l.status} but languages/${l.code}/reachy.po is missing`);

  // the English template
  const potPath = path.join(root, 'source', 'reachy.pot');
  let source = null;
  if (fs.existsSync(potPath)) {
    const pot = parsePo(fs.readFileSync(potPath, 'utf8'));
    for (const e of pot.errors) err('source/reachy.pot', e.line, e.message);
    source = new Map();
    for (const e of pot.entries) {
      if (e.obsolete) continue;
      if (e.msgctxt === undefined) err('source/reachy.pot', e.line, 'entry has no msgctxt (text id)');
      else if (source.has(e.msgctxt)) err('source/reachy.pot', e.line, `text id "${e.msgctxt}" appears twice`);
      else source.set(e.msgctxt, e);
    }
  } else if (dirs.length) {
    warn('source/reachy.pot', 0, 'no English template yet; translations are only checked against themselves');
  }

  // changed files (pull requests)
  let changed = null;
  if (opts.base) {
    changed = git(['diff', '--name-only', `${opts.base}...HEAD`]).split('\n').filter(Boolean);
    if (!opts.allowAnyPath) {
      for (const f of changed) if (!ALLOWED_PATHS.some((re) => re.test(f))) err(f, 0, 'only languages/<code>/reachy.po and glossary/<code>.md may change in a translation pull request; other files belong to the core team');
    }
    const touched = new Set(changed.map((f) => f.split('/')[1]).filter((c, i) => changed[i].startsWith('languages/')));
    if (touched.size > 1) warn('', 0, `this pull request changes ${touched.size} languages (${[...touched].join(', ')}); one language per pull request is easier to review`);
  }

  const sensitivePrefixes = fs.existsSync(path.join(root, 'tools', 'sensitive.json')) ? readJson(path.join(root, 'tools', 'sensitive.json')).prefixes : [];
  const sensitive = [];
  const stats = {};

  for (const code of dirs) {
    if (opts.lang && code !== opts.lang) continue;
    const lang = byCode.get(code);
    const rel = `languages/${code}/reachy.po`;
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) { err(rel, 0, 'missing'); continue; }
    const po = parsePo(fs.readFileSync(file, 'utf8'));
    for (const e of po.errors) err(rel, e.line, e.message);

    // header
    if (!po.headerEntry) err(rel, 1, 'header entry (msgid "") is missing');
    const hdrLang = po.header.get('Language');
    if (hdrLang && hdrLang.replace('_', '-') !== code) err(rel, po.headerEntry?.line ?? 1, `header says Language: ${hdrLang}, folder is ${code}`);
    const n = lang ? lang.plurals.length : nplurals(po.header.get('Plural-Forms'));
    if (lang && (po.header.get('Plural-Forms') ?? '').replace(/\s+/g, '') !== lang.pluralForms.replace(/\s+/g, '')) {
      err(rel, po.headerEntry?.line ?? 1, `Plural-Forms must be: ${lang.pluralForms}`);
    }

    // base version, for "English unchanged" and the sensitive list
    let baseEntries = null;
    if (opts.base && changed?.includes(rel)) {
      try { baseEntries = new Map(parsePo(git(['show', `${opts.base}:${rel}`])).entries.filter((e) => !e.obsolete).map((e) => [e.msgctxt, e])); }
      catch { baseEntries = new Map(); } // new file
    }

    const ids = new Set();
    const s = { total: 0, translated: 0, fuzzy: 0, empty: 0 };
    for (const e of po.entries) {
      if (e.obsolete) continue;
      const at = (m) => err(rel, e.line, `${e.msgctxt ?? '(no id)'}: ${m}`);
      const hint = (m) => warn(rel, e.line, `${e.msgctxt ?? '(no id)'}: ${m}`);
      if (e.msgctxt === undefined) { at('entry has no msgctxt (text id); never remove it'); continue; }
      if (ids.has(e.msgctxt)) { at('text id appears twice'); continue; }
      ids.add(e.msgctxt);

      // the English must match the template (and the base): only msgstr may change
      if (source) {
        const src = source.get(e.msgctxt);
        if (!src) { at('unknown text id: not in source/reachy.pot (never add or rename entries)'); continue; }
        if (src.msgid !== e.msgid) at('the English (msgid) differs from source/reachy.pot; never edit msgid');
        if ((src.msgid_plural ?? null) !== (e.msgid_plural ?? null)) at('msgid_plural differs from source/reachy.pot; never edit it');
      }
      const before = baseEntries?.get(e.msgctxt);
      if (before && (before.msgid !== e.msgid || (before.msgid_plural ?? null) !== (e.msgid_plural ?? null))) at('the English (msgid) was edited in this pull request; change only msgstr');

      // plural shape
      const plural = e.msgid_plural !== undefined;
      if (plural) {
        if (!e.msgstrIndexed) at('a plural text needs msgstr[0] … msgstr[n], not msgstr');
        else if (e.msgstr.length !== n || [...e.msgstr].some((x) => x === undefined)) at(`needs exactly ${n} plural forms (msgstr[0] … msgstr[${n - 1}]), found ${e.msgstr.filter((x) => x !== undefined).length}`);
      } else if (e.msgstrIndexed || e.msgstr.length !== 1) at('a text without msgid_plural has exactly one msgstr');

      s.total++;
      const forms = [...e.msgstr].map((x) => x ?? '');
      const filled = forms.filter((x) => x !== '');
      if (filled.length && filled.length < forms.length) at('some plural forms are filled in and some are empty; fill in all of them');
      if (!filled.length) { s.empty++; continue; }
      if (e.flags.includes('fuzzy')) s.fuzzy++;
      else if (isTranslated(e)) s.translated++;

      // content rules, on every filled form
      const english = plural ? `${e.msgid} ${e.msgid_plural}` : e.msgid;
      const want = placeholders(english);
      forms.forEach((t, i) => {
        if (!t) return;
        const label = plural ? `msgstr[${i}]` : 'msgstr';
        const got = placeholders(t);
        for (const p of got) if (!want.has(p)) at(`${label} has {${p}}, which the English doesn't have`);
        for (const p of want) if (!got.has(p) && !(plural && p === 'count')) at(`${label} is missing {${p}}`);
        if (LINK_RE.test(t) && !LINK_RE.test(english)) at(`${label} contains a link or address that isn't in the English`);
        if (HTML_RE.test(t) && !HTML_RE.test(english)) at(`${label} contains HTML that isn't in the English`);
        if (/^\s|\s$/.test(t) !== /^\s|\s$/.test(english)) hint(`${label}: spaces at the start or end differ from the English`);
        const en = plural ? (i === 0 ? e.msgid : e.msgid_plural) : e.msgid;
        if (en.length <= 30 && t.length > Math.max(en.length * 1.6, en.length + 6)) hint(`${label} is ${t.length} characters, the English ${en.length}; short texts have little room`);
        for (const w of KEEP_WORDS) if (en.includes(w) && !t.includes(w)) hint(`${label}: "${w}" is in the English but not in the translation (it is never translated)`);
      });

      // sensitive texts changed in this pull request
      if (baseEntries && sensitivePrefixes.some((p) => e.msgctxt.startsWith(p))) {
        const was = before ? [...before.msgstr].join('\u0000') + (before.flags.includes('fuzzy') ? '~' : '') : null;
        const now = forms.join('\u0000') + (e.flags.includes('fuzzy') ? '~' : '');
        if (was !== now) sensitive.push(`${code}:${e.msgctxt}`);
      }
    }
    if (source) {
      const missing = [...source.keys()].filter((k) => !ids.has(k));
      if (missing.length) err(rel, 0, `${missing.length} text id(s) from source/reachy.pot are missing (never delete entries): ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ' …' : ''}`);
    }
    stats[code] = s;
  }
  return { errors, warnings, sensitive, stats };
}

function main(argv) {
  const opts = {};
  let sensitiveOut = null;
  // --root: check another checkout (CI runs the base branch's checker on the pull request's files)
  let root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lang') opts.lang = argv[++i];
    else if (a === '--base') opts.base = argv[++i];
    else if (a === '--allow-any-path') opts.allowAnyPath = true;
    else if (a === '--sensitive-out') sensitiveOut = argv[++i];
    else if (a === '--root') root = path.resolve(argv[++i]);
    else { console.error(`unknown option ${a}`); process.exit(2); }
  }
  const r = checkRepo(root, opts);
  const gh = !!process.env.GITHUB_ACTIONS;
  const show = (kind, { file, line, message }) => {
    if (gh && file) console.log(`::${kind === '❌' ? 'error' : 'warning'} file=${file}${line ? `,line=${line}` : ''}::${message}`);
    console.log(`${kind} ${file}${line ? `:${line}` : ''}  ${message}`);
  };
  r.errors.forEach((e) => show('❌', e));
  r.warnings.forEach((w) => show('⚠️', w));
  for (const [code, s] of Object.entries(r.stats)) {
    console.log(`   ${code}: ${s.translated} translated · ${s.fuzzy} need review · ${s.empty} empty · ${s.total} total`);
  }
  if (sensitiveOut) fs.writeFileSync(sensitiveOut, JSON.stringify(r.sensitive, null, 2) + '\n');
  if (r.sensitive.length) console.log(`🔒 ${r.sensitive.length} sensitive text(s) changed: two native-speaker approvals needed`);
  console.log(r.errors.length ? `✗ ${r.errors.length} error(s), ${r.warnings.length} warning(s)` : `✓ no errors, ${r.warnings.length} warning(s)`);
  process.exit(r.errors.length ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
