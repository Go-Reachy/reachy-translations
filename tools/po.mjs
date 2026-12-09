// Minimal, dependency-free reader and writer for gettext .po / .pot files, enough for Reachy's checks and statistics.
// Supports: header, comments (# #. #: #, #|), msgctxt, msgid, msgid_plural, msgstr, msgstr[n], multi-line strings,
// obsolete entries (#~). Every entry remembers the line it starts on, for error messages.

const UNESCAPE = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', a: '\x07', b: '\b', f: '\f', v: '\v' };

/** Decode a quoted .po string literal (with the quotes). Throws on a malformed literal. */
export function unquote(lit) {
  if (!/^".*"$/.test(lit)) throw new Error(`expected a quoted string, got: ${lit}`);
  const body = lit.slice(1, -1);
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '\\') {
      const n = body[++i];
      if (n === undefined) throw new Error('string ends with a backslash');
      if (!(n in UNESCAPE)) throw new Error(`unknown escape \\${n}`);
      out += UNESCAPE[n];
    } else if (c === '"') {
      throw new Error('unescaped " inside a string');
    } else out += c;
  }
  return out;
}

/** Encode a string as a .po literal. */
export function quote(s) {
  return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"';
}

function newEntry(line) {
  return { line, comments: [], extracted: [], references: [], flags: [], previous: [], obsolete: false,
    msgctxt: undefined, msgid: undefined, msgid_plural: undefined, msgstr: [] };
}

/**
 * Parse .po text. Returns { header: Map, headerEntry, entries: [...], errors: [{line, message}] }.
 * Entries never include the header. A parse error is reported, and the reader carries on with the next entry.
 */
export function parsePo(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  const entries = [];
  const errors = [];
  let cur = null;
  let field = null; // { name, index }
  let sawKeyword = false;

  const finish = () => {
    if (cur && sawKeyword) {
      if (cur.msgid === undefined) errors.push({ line: cur.line, message: 'entry has no msgid' });
      else entries.push(cur);
    }
    cur = null; field = null; sawKeyword = false;
  };
  const append = (lineNo, lit) => {
    if (!field) { errors.push({ line: lineNo, message: 'text continues, but there is no msgid/msgstr before it' }); return; }
    let v;
    try { v = unquote(lit); } catch (e) { errors.push({ line: lineNo, message: e.message }); return; }
    if (field.name === 'msgstr') cur.msgstr[field.index] = (cur.msgstr[field.index] ?? '') + v;
    else cur[field.name] = (cur[field.name] ?? '') + v;
  };

  for (let i = 0; i < lines.length; i++) {
    const n = i + 1;
    let raw = lines[i].trim();
    if (raw === '') { finish(); continue; }
    let obsolete = false;
    if (raw.startsWith('#~')) { obsolete = true; raw = raw.slice(2).trim(); if (raw.startsWith('|')) continue; }
    if (!obsolete && raw.startsWith('#')) {
      if (cur && sawKeyword) finish();
      if (!cur) cur = newEntry(n);
      const kind = raw[1];
      const rest = raw.slice(2).trim();
      if (kind === '.') cur.extracted.push(rest);
      else if (kind === ':') cur.references.push(...rest.split(/\s+/).filter(Boolean));
      else if (kind === ',') cur.flags.push(...rest.split(',').map((s) => s.trim()).filter(Boolean));
      else if (kind === '|') cur.previous.push(rest);
      else if (kind === ' ' || kind === undefined) cur.comments.push(rest);   // translator comment; "# ai: …" marks an AI draft
      continue;
    }
    if (!cur) cur = newEntry(n);
    if (obsolete) cur.obsolete = true;
    if (raw.startsWith('"')) { append(n, raw); continue; }
    const m = raw.match(/^(msgctxt|msgid_plural|msgid|msgstr)(?:\[(\d+)\])?\s+(".*")$/);
    if (!m) { errors.push({ line: n, message: `can't read this line: ${raw.slice(0, 60)}` }); continue; }
    const [, kw, idx, lit] = m;
    if (kw === 'msgctxt' && sawKeyword && cur.msgid !== undefined) { finish(); cur = newEntry(n); if (obsolete) cur.obsolete = true; }
    if (kw === 'msgid' && cur.msgid !== undefined) { finish(); cur = newEntry(n); if (obsolete) cur.obsolete = true; }
    if (kw !== 'msgstr' && idx !== undefined) { errors.push({ line: n, message: `${kw} can't have an index` }); continue; }
    if (kw !== 'msgstr' && cur[kw] !== undefined) {
      errors.push({ line: n, message: `${kw} appears twice in one entry` }); continue;
    }
    sawKeyword = true;
    field = { name: kw, index: kw === 'msgstr' ? Number(idx ?? 0) : undefined };
    if (kw === 'msgstr') { cur.msgstrIndexed = cur.msgstrIndexed || idx !== undefined; cur.msgstr[field.index] = ''; }
    else cur[kw] = '';
    append(n, lit);
  }
  finish();

  let headerEntry = null;
  const header = new Map();
  const list = [];
  for (const e of entries) {
    if (!headerEntry && !e.obsolete && e.msgid === '' && e.msgctxt === undefined) {
      headerEntry = e;
      for (const l of (e.msgstr[0] ?? '').split('\n')) {
        const k = l.indexOf(':');
        if (k > 0) header.set(l.slice(0, k).trim(), l.slice(k + 1).trim());
      }
    } else list.push(e);
  }
  return { header, headerEntry, entries: list, errors };
}

/** True when the entry has a usable translation: every form filled in and not fuzzy. */
export function isTranslated(e) {
  return !e.obsolete && !e.flags.includes('fuzzy') && e.msgstr.length > 0 && e.msgstr.every((s) => typeof s === 'string' && s !== '');
}

/** Number of plural forms declared by a Plural-Forms header value, or undefined. */
export function nplurals(pluralForms) {
  const m = /nplurals\s*=\s*(\d+)/.exec(pluralForms ?? '');
  return m ? Number(m[1]) : undefined;
}
