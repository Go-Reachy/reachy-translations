# Review guide (reviewers and maintainers)

Reviewers decide what millions of words in the app look like. Thank you for doing it carefully and kindly.

## Before you approve

The automatic checks have already caught broken files, placeholders, plural counts and links. You check what a machine
can't:

- [ ] **Meaning:** says what the English says, no more and no less.
- [ ] **Natural:** a native speaker would say it this way.
- [ ] **Glossary:** agreed terms used; never-translate words kept.
- [ ] **Voice:** calm and plain; the language's polite form used everywhere.
- [ ] **Fits:** buttons and labels are short (look at the ⚠️ length hints).
- [ ] **Context:** read the `#.` comment. A word on a button may need a different form than in a title.
- [ ] **Plurals:** each form fits its numbers (try 1, 2, 5, 21 in your head).
- [ ] **Fuzzy flags:** removed only where the text was really checked.
- [ ] **No machine-translation leftovers:** odd word order, wrong terms, untranslated fragments.

## Sensitive texts need two approvals

Terms, privacy, location permission, payments, account deletion and the messages people send each other need an approval
from a listed native-speaker reviewer **and** a repository owner. The exact list is in [`tools/sensitive.json`](../tools/sensitive.json). The **Sensitive texts**
check stays red until both have approved. Read these texts twice and compare them with the English sentence by
sentence.

## How to give feedback

- Use GitHub's **Suggest changes**, so the author can accept with one click.
- Explain briefly *why*: "'ответчик' means *defendant* in law. The person who answers for a shared car is 'ответственный'".
- Point out good work too.
- Several rounds are normal. Large rewrites belong in an issue, not in someone else's pull request.

## When you're done reviewing

- **Approve** when the texts are ready. Your approval tells the repository owners it's checked by a native speaker.
- **Request changes** if something must be fixed first.
- Mixed languages, or files outside `languages/` and `glossary/`? Ask the author to split it.
- Something that looks like a hidden link, a scam or offensive text: request changes and report it as described in
  [SECURITY.md](../SECURITY.md).

## Final approval and merge (repository owners)

Only repository owners can approve a pull request for merging and merge it. Before merging, an owner checks that:
- the checks are ✅ (including **Sensitive texts**, which needs one approving native-speaker reviewer plus an owner);
- at least one listed reviewer or maintainer of the language approved, unless the owners decide otherwise;
- the merge is a **squash and merge** with the title `<code>: …`.

## Response times

| | Target |
|---|---|
| First response on a pull request | 3 days |
| Sensitive texts | 5 days (two reviewers) |
| Translation error reported from the app | 7 days |

Can't keep up? Say so in an issue and the core team will help find another reviewer. That's a normal part of the role.
