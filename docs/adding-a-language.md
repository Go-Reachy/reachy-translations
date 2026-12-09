# Adding a new language

Bringing a language to Reachy takes four steps, and you're never alone at any of them.

```
request ──► set-up (core team, ~2 days) ──► translate + review ──► active ──► live at 70 %
 you          you get a ready file            you + reviewers        testers      everyone
```

## 1. Ask for it

[Open a "New language" issue](../../../issues/new?template=new-language.yml) and tell us:
- the language, and the variant if it matters (Brazilian or European Portuguese, Simplified or Traditional Chinese …);
- that you're a native speaker, and whether you can be its **first maintainer** (review others, keep the glossary);
- roughly how much time you can give. Even a few hours a week finishes a language in a few weeks.

Native speakers only, please. You're very welcome to bring a friend as a second reviewer.

## 2. We set it up (core team)

Within about 2 working days the core team:
1. adds the language to [`languages.json`](../languages.json) with status **planned**, its
   [plural rules](#plural-rules) and you as maintainer;
2. creates `languages/<code>/reachy.po` from the current English, every entry empty;
3. creates `glossary/<code>.md` from the [template](../glossary/TEMPLATE.md);
4. gives you **Triage** access; from then on a bot asks you to review every pull request for your language;
5. comments on your issue with links. That's your start signal.

**Language codes** follow BCP 47, as short as possible: `ru`, `es`, `ka`, `pt-BR`, `zh-Hans`. A region or script is
added only when two variants really differ.

## 3. Translate, with a plan

1. **Glossary first.** Agree the key words before anything else: Reacher, driver, street cleaning, ticket, tow, sticker,
   the sign names. Fill in `glossary/<code>.md` and open a pull request. One hour here saves days of fixes later.
2. **Then in this order**, so the language is useful early:
   1. `common.*`, `tabs.*`, `nav.*`: buttons and navigation everyone sees
   2. sign-up and sign-in
   3. home screen, cars, QR sticker, requests between people
   4. map and street cleaning
   5. everything else
3. **Pull requests of about 100–300 texts**, one area at a time. They're easier to review.
4. Follow the [translation guide](translation-guide.md) and [CONTRIBUTING.md](../CONTRIBUTING.md).

## 4. Testing and going live

Once the language is `active`, it is in the **Reachy test app** (Account → Language) from the next test build. Testers,
ideally including you, use it on a real phone and report wrong texts with the
[translation error](../../../issues/new?template=translation-error.yml) form.

Everyone else sees it **grey, "Coming soon"** until **70 %** of its texts are checked (`liveAt` in `languages.json`). Then
it goes live by itself with the next App Store / Google Play release; texts still unchecked show in English. Nobody sets
"live" by hand.

## Plural rules

Each language says how many plural forms it has and which number uses which form. We use the
[Unicode CLDR](https://cldr.unicode.org/index/cldr-spec/plural-rules) categories (`one`, `few`, `many`, `other` …),
written in the `.po` header as `Plural-Forms`. The core team sets this up. Examples:

| Language | Forms | `msgstr[0]` | `msgstr[1]` | `msgstr[2]` |
|---|---|---|---|---|
| English, Georgian | 2 | 1 car | 2, 5, 21 cars | |
| Russian | 3 | 1, 21 машина | 2–4, 22 машины | 5–20, 25 машин |
| Spanish | 3 | 1 auto | 1 000 000 de autos | 2, 5 autos |

## Right-to-left languages

Arabic, Hebrew, Persian, Urdu and other right-to-left languages are welcome. The app needs layout work before they can go
live, so they can be translated and wait in **planned** or "Coming soon" until the app supports them. Say so in your
request and we'll tell you where we are.
