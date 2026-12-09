# Translation guide

Reachy talks to people in stressful moments: a car is blocking their driveway, a ticket arrived, the street-cleaning truck
is coming. Good translation keeps them calm and tells them exactly what to do.

## Voice

- **Calm, friendly, plain.** Like a helpful neighbour who knows the rules, not a government form and not an ad.
- **Short.** Phone screens are small. If the English is 3 words, aim for 3–5.
- **Clear actions.** Buttons are verbs: "Save", "Send request", "Move my car".
- **Natural, not literal.** Translate what the sentence means. Rewrite it if a word-for-word version sounds odd.
- **Polite form.** Each language chooses formal or informal and keeps to it everywhere. See its glossary (for example:
  Spanish *tú*, Russian *вы*, Georgian *თქვენ*).
- **No slang, no jokes** that don't travel, no exclamation marks unless the English has one.

## Never translate

Keep these exactly as written. Adapt grammar around them if your language needs to (case endings are fine):

| Keep | Why |
|---|---|
| **Reachy**, **reachy.** | Our brand |
| **Premium** | Plan name |
| **Reacher** | Our name for the person who scans a sticker. Use it as a name; your glossary may add a short explanation where it first appears |
| **NYC**, **311**, **NYC Finance**, **DOT** | Official names people search for |
| **QR**, **VIN**, **OBD**, **Check Engine** | Technical terms printed on cars and stickers |
| **Citi Bike** and other brand names | Brands |
| Email addresses, web addresses, `$`, `mi`, `mph` | Exact values |

## Street signs

People must recognise the real sign on the street, which is in English. Where a sentence names a sign, translate the
meaning and keep the English sign words in brackets:

> Prohibido estacionar ("No Parking") de 8 a 9

Short labels (a map legend, a filter) are translated only. Sign types have legal differences: **No Parking**, **No
Standing** and **No Stopping** are three different rules. Keep them distinct in your language, and check your glossary.

## Buttons and settings outside the app

When Reachy tells people to tap something in their **phone's settings** or on a **city website**, translate the
instruction but keep the button name in English in brackets. Their phone or the site may be in English:

> Откройте «Настройки» (Settings) → «Конфиденциальность» (Privacy)

## Placeholders

`{name}`, `{count}`, `{car}`, `{time}`, `{app}` are replaced by real values. Keep each one exactly, braces included. You
may move it within the sentence:

```po
msgid "{name} is waiting at {place}"
msgstr "{place}: вас ждёт {name}"
```

Watch case endings around placeholders. If `{car}` could be any car name, choose a sentence shape where the name doesn't
need to change form.

## Plurals

Texts with a number have one form per plural category of your language:

```po
msgid "{count} car"
msgid_plural "{count} cars"
msgstr[0] "{count} машина"
msgstr[1] "{count} машины"
msgstr[2] "{count} машин"
```

Your language's forms are listed in the file header (`Plural-Forms`) and in
[Adding a language](adding-a-language.md#plural-rules). Fill in **every** `msgstr[n]`, even if two look the same.

## Length

- **Buttons, tabs, labels:** keep close to the English length. The checks warn above 1.6× the English for short texts.
- **If it can't be short,** choose a shorter word that's still clear rather than an abbreviation nobody knows.

## Dates, numbers, money

The app formats dates, times, numbers and distances for each language by itself. Translate words like "today" or
"tomorrow", not formats. Money stays in US dollars with `$` (`$65`), because the fines are American.

## Sensitive texts

Terms, consent, privacy, payments, account deletion, and messages sent between people must be **exact**. Don't soften,
shorten or add. These need two reviewers. When unsure, ask in the pull request.

## "Needs review" (fuzzy)

An entry marked `#, fuzzy` (Poedit: **Needs work**) is not shown in the app yet. It's there because:
- it's an **AI draft**: a machine translation we prepared to save you time, marked with a `# ai: …` line above it, or
- the **English changed** since it was translated: the old English is shown on a `#| msgid "…"` line.

Check it against the current English, fix it if needed, and remove the flag (and the `# ai: …` line). Never remove the
flag without reading the text. Most texts start as AI drafts: checking them is the fastest way to bring a language to
100 %.

## Machine translation

You may use a translation tool as a starting point, but you're responsible for every word. Read each text as a native
speaker would. Reviewers reject unchecked machine output.

## Glossaries

Each language keeps its agreed words in [`glossary/<code>.md`](../glossary/). Follow it. To change a term, open a pull
request to the glossary first, so the whole language changes together.
