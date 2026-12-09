# Contributing to Reachy translations

Thank you for helping. Fixing one word is a real contribution, and so is translating a thousand texts.

- [Before you start](#before-you-start)
- [Option A: Poedit (recommended)](#option-a-poedit-recommended)
- [Option B: the GitHub web editor](#option-b-the-github-web-editor)
- [Option C: the command line](#option-c-the-command-line)
- [Your pull request](#your-pull-request)
- [What the checks look at](#what-the-checks-look-at)
- [Review and merge](#review-and-merge)
- [Rules that keep the app working](#rules-that-keep-the-app-working)

## Before you start

1. **Read the [translation guide](docs/translation-guide.md)** and your language's glossary in [`glossary/`](glossary/).
   Ten minutes of reading saves hours of review.
2. **Check what's open.** Look at the [issues](../../issues) and [pull requests](../../pulls) for your language, so two
   people don't translate the same texts.
3. **Big piece of work?** Open an issue first ("Translate the Map screens into Polish") and the maintainer will confirm.
4. **Your language isn't here?** Follow [Adding a language](docs/adding-a-language.md) instead.

### How a text looks in a `.po` file

```po
#. Screen: More → Language
#: more.language.title
msgctxt "more.language.title"
msgid "Language"
msgstr "Язык"
```

| Line | What it is | Do you change it? |
|---|---|---|
| `#.` | Where the text appears in the app | No |
| `msgctxt` | The text's id in the app | **Never** |
| `msgid` | The English | **Never** |
| `msgstr` | Your translation | **Yes, only this** |
| `#, fuzzy` | "Needs review": a draft, or the English changed | Delete it once you've checked the translation |
| `# ai: …` | The draft was made by machine translation | Delete it together with `#, fuzzy` once you've checked it |

Texts with a number have one line per plural form, for example `msgstr[0]`, `msgstr[1]`, `msgstr[2]` in Russian. See
[Plurals](docs/translation-guide.md#plurals).

## Option A: Poedit (recommended)

Poedit is a free desktop app that shows the English next to your translation, warns about mistakes and handles plurals.

1. **Fork** this repository (top right, **Fork**), so you have your own copy.
2. **Download** your fork: **Code → Download ZIP**, or `git clone` it if you use git.
3. Install [Poedit](https://poedit.net) and open `languages/<your-code>/reachy.po`.
4. Translate. Texts marked **Needs work** are drafts or texts whose English changed. Check each one, fix it if needed,
   and turn off **Needs work**.
5. **Save** (Poedit keeps the file format exactly right).
6. Upload the changed file to your fork: open `languages/<your-code>/` in your fork on GitHub, then **Add file →
   Upload files**. Or commit and push it with git.
7. Open a pull request (see [Your pull request](#your-pull-request)).

> Poedit settings: **Preferences → General → Name / Email** go into the file header. Use the name you want credited.
> Turn off **Automatically compile MO file**; we don't use `.mo` files.

## Option B: the GitHub web editor

Good for small fixes, with nothing to install.

1. Open `languages/<your-code>/reachy.po` on GitHub.
2. Press **Ctrl+F / ⌘F** in the browser to find the text you want to fix.
3. Click the **pencil** (Edit). GitHub forks the repository for you.
4. Change only the `msgstr "…"` lines. If the entry has a `#, fuzzy` line (and a `# ai: …` line) and you've checked it, delete those lines.
5. **Commit changes…** → choose **Create a new branch** → **Propose changes** → **Create pull request**.

## Option C: the command line

```sh
git clone https://github.com/<you>/reachy-translations.git
cd reachy-translations
git switch -c ru/map-screens          # <language>/<what>
# edit languages/ru/reachy.po with any editor or Poedit
node tools/check.mjs --lang ru        # the same check the pull request runs (Node.js 20 or newer)
git commit -am "ru: translate the Map screens"
git push -u origin ru/map-screens
```

Commit messages start with the language code: `ru: fix plural of "car"`, `es: translate Street cleaning`.

## Your pull request

- **One language per pull request.** The right maintainer reviews it faster.
- **Title:** `<code>: <what changed>`, for example `ka: translate the Health tab`.
- Fill in the template. Screenshots are welcome when you've seen a text in the app.
- First pull request? The contributor-agreement bot leaves a comment. Reply as it asks (one time only).
- Keep pull requests reasonably small. Up to a few hundred texts is easy to review; a whole language at once is not.

## What the checks look at

Every pull request runs `node tools/check.mjs`. A ❌ blocks the merge; a ⚠️ is a hint for you and the reviewer.

| Check | ❌ / ⚠️ | Why |
|---|---|---|
| The file reads as valid `.po` | ❌ | A broken file can't be imported |
| `msgctxt` / `msgid` unchanged and known | ❌ | They connect your text to the app |
| Same `{placeholders}` as the English | ❌ | `{name}` is replaced by a real value; a missing or renamed one shows wrong text |
| Right number of plural forms | ❌ | Each form is used for different numbers |
| No links or HTML that aren't in the English | ❌ | Keeps people safe |
| Only `languages/` and `glossary/` changed | ❌ | Other files belong to the core team |
| Much longer than the English (short texts) | ⚠️ | Buttons and labels have little room |
| A never-translate word is missing ("Reachy", "NYC" …) | ⚠️ | Brand and official names stay as they are |
| Spaces at the start or end differ | ⚠️ | Usually a typo |

## Review and merge

1. The **maintainer and reviewers** of your language are asked to review automatically, within about **3 days**. No
   reviewer yet? The repository owners find a native speaker or ask you to wait.
2. **Sensitive texts** need a native-speaker reviewer's approval **and** a repository owner's: terms, privacy, location permission, payments, account
   deletion and messages between people ([the list](tools/sensitive.json)). The **Sensitive texts** check waits for both.
3. The reviewer may suggest changes right in the pull request. Accept the suggestion or reply.
4. A **repository owner** gives the final approval and merges. Only owners can merge.
5. After the merge, your texts are in the **next Reachy test build** and in the **next store release** for
   everyone (a store release is refused while merged translations are missing from it). Your name goes into [CREDITS.md](CREDITS.md).

## Rules that keep the app working

- Change only `msgstr` lines, `#, fuzzy` flags and `# ai: …` lines. Never `msgctxt`, `msgid`, `msgid_plural` or the `#.` / `#:` comments.
- Don't add or remove entries. The core team updates the list of texts from the app.
- Keep every `{placeholder}` exactly as written. You may move it within the sentence.
- Don't translate brand and official names (see the [guide](docs/translation-guide.md#never-translate)).
- Never use machine translation without checking every word. Reviewers can tell, and we'd rather show English than a
  wrong sentence.
- Never put private information, links or ads in a translation.

Questions? See [SUPPORT.md](SUPPORT.md).
