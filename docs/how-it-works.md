# How it works

From a word typed in this repository to a driver's phone.

```mermaid
flowchart LR
  A[Reachy app<br/>English source] -->|core team exports<br/>public texts| B[source/reachy.pot]
  B -->|merged into| C[languages/&lt;code&gt;/reachy.po]
  C -->|pull request| D{Checks<br/>+ native review}
  D -->|merge| E[main]
  E -->|pulled by the team| F[next Reachy<br/>test build]
  F -->|next store release| G[App Store /<br/>Google Play]
```

## 1. English goes out

The Reachy team writes all English in the app. When features are released, the core team exports their texts to
`source/reachy.pot` and merges the changes into every `languages/<code>/reachy.po`:
- **new texts** arrive as an **AI draft** (`#, fuzzy` + `# ai: …`), or empty when there is no draft yet;
- **changed English** keeps your old translation but marks it **fuzzy** (needs review), with the old English on a `#|` line;
- **removed texts** are removed.

Only texts of features that are already public are exported.

Files are standard **GNU gettext** `.po` / `.pot`: any gettext tool works on them (Poedit, Weblate, `msgfmt`, `msgmerge`),
and every pull request is also checked by gettext's own `msgfmt -c` and `msgcmp`.

## 2. You translate

You change `msgstr` lines and open a pull request. The checks (`tools/check.mjs`) and a native-speaker review keep
quality high. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## 3. Into the app

The Reachy team pulls this repository into the app (`npm run i18n:pull` in the app's code) whenever translations were
merged, and **always before a store release**: a release is refused while newer translations are waiting here. The pull:
1. takes the latest `main` of this repository (it only reads the text files; it never runs code from here);
2. keeps only entries that are **translated, not fuzzy, still matching the current English, and valid**;
3. builds the app's language files from them, and the app's full test suite checks the result.

The next **test build** carries the new texts. Everyone else gets them with the **next
release on the App Store and Google Play**. Every public version of the app is reviewed by Apple and Google first, so
the app never downloads texts by itself.

## When a text isn't checked yet: English or the AI draft

For any single text that has no checked translation, `languages.json` decides per language (`"fallback"`):
- `"english"`: the app shows the **English**. People see a few English sentences, never an unchecked translation.
  This is the setting for every language with active volunteers.
- `"ai"`: the app shows the **AI draft** where nobody has checked the text yet (still never a draft made for older English).
  A plan B for languages nobody translates yet, so their speakers get their language rather than English.

The **test app** always shows AI drafts, so testers can try a language before it's finished and report what's wrong.

## Statuses

| Status | Who sees it |
|---|---|
| `planned` | Nobody. The language is being set up or translated |
| `testing` | The Reachy test group, in More → Language |
| `live` | Everyone with the app version that contains it |

See [Adding a language](adding-a-language.md#from-testing-to-live) for when a language moves on.

## Files

| Path | What | Who edits |
|---|---|---|
| `source/reachy.pot` | English template, generated | Core team (by tool) |
| `languages/<code>/reachy.po` | Translations | Contributors |
| `languages.json` | Languages, status, plural rules, maintainers | Core team |
| `glossary/<code>.md` | Agreed words per language | Maintainers |
| `tools/` | Checks and statistics | Core team |
| `CREDITS.md` | Contributors | Generated |
