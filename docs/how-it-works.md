# How it works

From a word typed in this repository to a driver's phone.

```mermaid
flowchart LR
  A[Reachy app<br/>English source] -->|core team exports<br/>public texts| B[source/reachy.pot]
  B -->|merged into| C[languages/&lt;code&gt;/reachy.po]
  C -->|pull request| D{Checks<br/>+ native review}
  D -->|merge| E[main]
  E -->|nightly import| F[Reachy test app<br/>next morning]
  F -->|next store release| G[App Store /<br/>Google Play]
```

## 1. English goes out

The Reachy team writes all English in the app. When features are released, the core team exports their texts to
`source/reachy.pot` and merges the changes into every `languages/<code>/reachy.po`:
- **new texts** appear empty;
- **changed English** keeps your old translation but marks it **fuzzy** (needs review);
- **removed texts** become obsolete (`#~` lines) and stay as a reference until the next clean-up.

Only texts of features that are already public are exported.

## 2. You translate

You change `msgstr` lines and open a pull request. The checks (`tools/check.mjs`) and a native-speaker review keep
quality high. See [CONTRIBUTING.md](../CONTRIBUTING.md).

## 3. Into the app

Every night, Reachy's build system:
1. takes the latest `main` of this repository;
2. keeps only entries that are **translated, not fuzzy, still matching the current English, and valid**;
3. builds the app's language files from them and runs the app's full test suite.

If everything is green, the **test app** gets the new texts the next morning. Everyone else gets them with the **next
release on the App Store and Google Play**. Every public version of the app is reviewed by Apple and Google first, so
the app never downloads texts by itself.

## The English fallback

For any single text that has no checked translation, the app shows the **English**. A language can go out while it's
still 90 % done. People see a few English sentences, never a blank screen and never a wrong translation.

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
