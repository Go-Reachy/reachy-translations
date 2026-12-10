// Tests for the pull-request check, the .po reader and the statistics. Run: node --test tools/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parsePo, isTranslated, unquote } from '../po.mjs';
import { checkRepo } from '../check.mjs';
import { collectStats, renderTable, updateReadme } from '../stats.mjs';

const RU_FORMS = 'nplurals=3; plural=(n % 10 == 1 && n % 100 != 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2);';
const header = (lang, forms) => `msgid ""\nmsgstr ""\n"Language: ${lang}\\n"\n"Plural-Forms: ${forms}\\n"\n"Content-Type: text/plain; charset=UTF-8\\n"\n`;
const POT = `${header('en', 'nplurals=2; plural=(n != 1);')}
#. Screen: More → Language
msgctxt "more.language.title"
msgid "Language"
msgstr ""

msgctxt "dashboard.waiting"
msgid "{name} is waiting at {place}"
msgstr ""

msgctxt "cars.count"
msgid "{count} car"
msgid_plural "{count} cars"
msgstr[0] ""
msgstr[1] ""

msgctxt "terms.accept"
msgid "I agree to the Reachy terms"
msgstr ""
`;
const GOOD_RU = `${header('ru', RU_FORMS)}
msgctxt "more.language.title"
msgid "Language"
msgstr "Язык"

msgctxt "dashboard.waiting"
msgid "{name} is waiting at {place}"
msgstr "{place}: вас ждёт {name}"

msgctxt "cars.count"
msgid "{count} car"
msgid_plural "{count} cars"
msgstr[0] "{count} машина"
msgstr[1] "{count} машины"
msgstr[2] "{count} машин"

#, fuzzy
msgctxt "terms.accept"
msgid "I agree to the Reachy terms"
msgstr "Я принимаю условия Reachy"
`;

function makeRepo(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reachy-tr-'));
  const all = {
    'languages.json': JSON.stringify({ source: 'en', languages: [
      { code: 'ru', name: 'Russian', native: 'Русский', status: 'testing', plurals: ['one', 'few', 'many'], pluralForms: RU_FORMS, maintainers: [], reviewers: [] },
    ] }),
    'tools/sensitive.json': JSON.stringify({ prefixes: ['terms.'] }),
    'source/reachy.pot': POT,
    'languages/ru/reachy.po': GOOD_RU,
    ...files,
  };
  for (const [rel, text] of Object.entries(all)) {
    if (text === null) continue;
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}
const messages = (r) => r.errors.map((e) => e.message).join('\n');
const withRu = (fn) => makeRepo({ 'languages/ru/reachy.po': fn(GOOD_RU) });

// ── the .po reader ──────────────────────────────────────────────────────────
test('reader: header, context, plurals, flags, comments, multi-line strings', () => {
  const po = parsePo(GOOD_RU + '\n#. note\nmsgctxt "x.long"\nmsgid ""\n"two "\n"lines"\nmsgstr "дв\\"е"\n');
  assert.equal(po.errors.length, 0);
  assert.equal(po.header.get('Language'), 'ru');
  const byId = Object.fromEntries(po.entries.map((e) => [e.msgctxt, e]));
  assert.deepEqual(byId['cars.count'].msgstr, ['{count} машина', '{count} машины', '{count} машин']);
  assert.equal(byId['cars.count'].msgid_plural, '{count} cars');
  assert.ok(byId['terms.accept'].flags.includes('fuzzy'));
  assert.equal(isTranslated(byId['terms.accept']), false, 'fuzzy is not translated');
  assert.equal(isTranslated(byId['more.language.title']), true);
  assert.equal(byId['x.long'].msgid, 'two lines');
  assert.equal(byId['x.long'].msgstr[0], 'дв"е');
  assert.deepEqual(byId['x.long'].extracted, ['note']);
});

test('reader: obsolete entries are kept apart, broken lines reported with their line number', () => {
  const po = parsePo(`${header('ru', RU_FORMS)}\n#~ msgctxt "old.one"\n#~ msgid "Old"\n#~ msgstr "Старое"\n\nmsgctxt "a"\nmsgid "A"\nmsgstr "A" junk\n`);
  assert.equal(po.entries.find((e) => e.msgctxt === 'old.one').obsolete, true);
  assert.equal(po.errors.length, 1);
  assert.equal(po.errors[0].line, 13);
});

test('reader: bad escapes and stray quotes are errors', () => {
  assert.throws(() => unquote('"a\\q"'));
  assert.throws(() => unquote('"a"b"'));
  assert.equal(unquote('"a\\nb\\\\"'), 'a\nb\\');
});

// ── the check ──────────────────────────────────────────────────────────────
test('check: a good file passes', () => {
  const r = checkRepo(makeRepo({}));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.stats.ru, { total: 4, translated: 3, fuzzy: 1, empty: 0 });
});

test('check: a missing or renamed placeholder fails', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace('"{place}: вас ждёт {name}"', '"{place}: вас ждёт"')))), /missing \{name\}/);
  assert.match(messages(checkRepo(withRu((s) => s.replace('"{place}: вас ждёт {name}"', '"{place}: вас ждёт {имя}"')))), /missing \{name\}/);
  assert.match(messages(checkRepo(withRu((s) => s.replace('"{place}: вас ждёт {name}"', '"{place}: {who} ждёт {name}"')))), /has \{who\}/);
});

test('check: {count} may be left out of a plural form (e.g. "одна машина")', () => {
  assert.deepEqual(checkRepo(withRu((s) => s.replace('"{count} машина"', '"одна машина"'))).errors, []);
});

test('check: wrong number of plural forms fails', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace('msgstr[2] "{count} машин"\n', '')))), /exactly 3 plural forms/);
});

test('check: half-filled plurals fail', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace('"{count} машин"', '""')))), /some plural forms are filled in/);
});

test('check: editing the English fails', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace('msgid "Language"', 'msgid "Languages"')))), /differs from source\/reachy\.pot/);
});

test('check: unknown, duplicate or missing text ids fail', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace('msgctxt "more.language.title"', 'msgctxt "more.language.titel"')))), /unknown text id/);
  assert.match(messages(checkRepo(withRu((s) => s + '\nmsgctxt "more.language.title"\nmsgid "Language"\nmsgstr "Язык"\n'))), /appears twice/);
  assert.match(messages(checkRepo(withRu((s) => s.replace(/#, fuzzy\nmsgctxt "terms\.accept"[\s\S]*$/, '')))), /missing \(never delete entries\)/);
});

test('check: links and HTML not in the English fail', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace('"Язык"', '"Язык https://evil.example"')))), /link or address/);
  assert.match(messages(checkRepo(withRu((s) => s.replace('"Язык"', '"Язык pay@evil.example"')))), /link or address/);
  assert.match(messages(checkRepo(withRu((s) => s.replace('"Язык"', '"<b>Язык</b>"')))), /HTML/);
});

test('check: wrong Plural-Forms header or Language fails', () => {
  assert.match(messages(checkRepo(withRu((s) => s.replace(RU_FORMS, 'nplurals=2; plural=(n != 1);')))), /Plural-Forms must be/);
  assert.match(messages(checkRepo(withRu((s) => s.replace('Language: ru', 'Language: uk')))), /folder is ru/);
});

test('check: an unregistered language folder fails; languages.json is validated', () => {
  assert.match(messages(checkRepo(makeRepo({ 'languages/xx/reachy.po': GOOD_RU }))), /not in languages\.json/);
  const bad = JSON.stringify({ languages: [{ code: 'Russian', name: 'R', native: 'R', status: 'done', plurals: ['one'], pluralForms: RU_FORMS, maintainers: [], reviewers: [] }] });
  const m = messages(checkRepo(makeRepo({ 'languages.json': bad, 'languages/ru/reachy.po': null })));
  assert.match(m, /code must look like/);
  assert.match(m, /status must be/);
  assert.match(m, /pluralForms says 3 forms, plurals lists 1/);
});

test('check: warnings for long short texts and dropped never-translate words do not fail', () => {
  const r = checkRepo(withRu((s) => s.replace('"Язык"', '"Язык интерфейса приложения"').replace('"Я принимаю условия Reachy"', '"Я принимаю условия"')));
  assert.deepEqual(r.errors, []);
  const w = r.warnings.map((x) => x.message).join('\n');
  assert.match(w, /short texts have little room/);
  assert.match(w, /"Reachy" is in the English/);
});

// ── pull-request mode (--base) ──────────────────────────────────────────────
function fakeGit(changed, baseFiles) {
  return (args) => {
    if (args[0] === 'diff') return changed.join('\n') + '\n';
    if (args[0] === 'show') {
      const rel = args[1].split(':')[1];
      if (!(rel in baseFiles)) throw new Error('not in base');
      return baseFiles[rel];
    }
    throw new Error(`unexpected git ${args.join(' ')}`);
  };
}

test('pull request: files outside languages/ and glossary/ fail unless core team', () => {
  const root = makeRepo({});
  const git = fakeGit(['languages/ru/reachy.po', 'tools/check.mjs'], { 'languages/ru/reachy.po': GOOD_RU });
  assert.match(messages(checkRepo(root, { base: 'origin/main', git })), /belong to the core team/);
  assert.deepEqual(checkRepo(root, { base: 'origin/main', git, allowAnyPath: true }).errors, []);
});

test('pull request: changing a sensitive text is listed; other texts are not', () => {
  const root = withRu((s) => s.replace('#, fuzzy\n', '').replace('"Язык"', '"Языки"'));
  const r = checkRepo(root, { base: 'origin/main', git: fakeGit(['languages/ru/reachy.po'], { 'languages/ru/reachy.po': GOOD_RU }) });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.sensitive, ['ru:terms.accept'], 'removing the fuzzy flag on a terms text needs two approvals');
});

test('pull request: editing the English is caught even without a template', () => {
  const root = makeRepo({ 'source/reachy.pot': null, 'languages/ru/reachy.po': GOOD_RU.replace('msgid "Language"', 'msgid "Lang"') });
  const r = checkRepo(root, { base: 'origin/main', git: fakeGit(['languages/ru/reachy.po'], { 'languages/ru/reachy.po': GOOD_RU }) });
  assert.match(messages(r), /edited in this pull request/);
});

// ── statistics ─────────────────────────────────────────────────────────────
test('stats: counts translated and needs-review against the template; README table is replaced in place', () => {
  const rows = collectStats(makeRepo({}));
  assert.deepEqual(rows.map((r) => [r.code, r.total, r.translated, r.fuzzy, r.percent]), [['ru', 4, 3, 1, 75]]);
  const table = renderTable(rows);
  assert.match(table, /\| Русский \| `ru` \| testing \| 75 % \(3 \/ 4\) \| 1 \| English \| \*looking for a maintainer\* \|/);
  const readme = 'intro\n<!-- languages:start — generated -->\nOLD\n<!-- languages:end -->\nend';
  const out = updateReadme(readme, table);
  assert.ok(out.startsWith('intro\n<!-- languages:start — generated -->\n| Language'));
  assert.ok(out.endsWith('\n<!-- languages:end -->\nend'));
  assert.throws(() => updateReadme('no markers', table));
});

// ── CI-145: AI drafts and the per-language fallback ───────────────────────────
const AI_RU = (po) => po.replace('#, fuzzy\nmsgctxt "terms.accept"', '# ai: a machine draft; a native speaker checks it, then removes "fuzzy" and this line\n#, fuzzy\nmsgctxt "terms.accept"');

test('reader: translator comments are kept (the "# ai" line marks an AI draft)', () => {
  const e = parsePo(AI_RU(GOOD_RU)).entries.find((x) => x.msgctxt === 'terms.accept');
  assert.ok(e.comments[0].startsWith('ai:'));
});

test('stats: AI drafts are counted apart from other needs-review texts; the README shows them', () => {
  const rows = collectStats(makeRepo({ 'languages/ru/reachy.po': AI_RU(GOOD_RU) }));
  assert.deepEqual(rows.map((r) => [r.code, r.translated, r.fuzzy, r.ai]), [['ru', 3, 1, 1]]);
  assert.match(renderTable(rows), /\| Русский \| `ru` \| testing \| 75 % \(3 \/ 4\) \| 1 \(1 AI\) \| English \|/);
});

test('check: fallback is optional, and only "english" or "ai"', () => {
  const lang = (fallback) => JSON.stringify({ languages: [{ code: 'ru', name: 'Russian', native: 'Русский', status: 'testing', plurals: ['one', 'few', 'many'], pluralForms: RU_FORMS, maintainers: [], reviewers: [], fallback }] });
  assert.equal(checkRepo(makeRepo({ 'languages.json': lang('ai') })).errors.length, 0);
  assert.match(messages(checkRepo(makeRepo({ 'languages.json': lang('google') }))), /fallback must be "english" or "ai"/);
});

// ── CI-145 step 1 of 2: the checker accepts the new language fields next to the old ones ──
test('check (step 1): new fields accepted — active, short, liveAt; the old shape still passes; bad values refused', () => {
  const L = (extra, top = {}) => JSON.stringify({ ...top, languages: [{ code: 'ru', name: 'Russian', native: 'Русский', status: 'testing', plurals: ['one', 'few', 'many'], pluralForms: RU_FORMS, maintainers: [], reviewers: [], ...extra }] });
  assert.equal(checkRepo(makeRepo({ 'languages.json': L({}) })).errors.length, 0);
  assert.equal(checkRepo(makeRepo({ 'languages.json': L({ status: 'active', short: 'RU', icon: 'globe' }, { liveAt: 70 }) })).errors.length, 0);
  assert.match(messages(checkRepo(makeRepo({ 'languages.json': L({ short: '' }) }))), /"short" must be/);
  assert.match(messages(checkRepo(makeRepo({ 'languages.json': L({ short: 'RUSSIAN' }) }))), /"short" must be/);
  assert.match(messages(checkRepo(makeRepo({ 'languages.json': L({}, { liveAt: 0 }) }))), /liveAt must be/);
  assert.match(messages(checkRepo(makeRepo({ 'languages.json': L({}, { liveAt: 70.5 }) }))), /liveAt must be/);
  assert.match(messages(checkRepo(makeRepo({ 'languages.json': L({ status: 'done' }) }))), /status must be/);
});
