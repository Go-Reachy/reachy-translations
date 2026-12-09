# Governance

How decisions are made in this repository, and how you can take on more responsibility.

## Roles

| Role | Who | Can |
|---|---|---|
| **Contributor** | Anyone who has accepted the [CLA](CLA.md) | Open pull requests and issues, comment, suggest |
| **Reviewer** | Trusted native speakers of one language | Approve pull requests for that language |
| **Maintainer** | 1–3 people per language | Everything a reviewer can, plus lead reviewer for the language: keep the glossary and settle wording questions |
| **Repository owners** (the core team) | Reachy founders | The only people who give the final approval and merge. Own the source texts, tools, checks and process; set a language's status; final say on brand, legal and safety wording |

Maintainers and reviewers are listed in [`languages.json`](languages.json). A bot asks them to review every pull request for
their language.

### What each role can do on GitHub

| Role | GitHub access | In practice |
|---|---|---|
| Contributor | none (works from a fork) | Opens pull requests; can't change this repository directly |
| Reviewer | **Triage** | Reviews; labels and closes issues; their approval counts as the native-speaker check for sensitive texts |
| Maintainer | **Triage** | Same as a reviewer, as the language's lead reviewer |
| Repository owners | organization owner, **Admin** | The only approval that lets a pull request merge; settings, tools, source texts |

Every pull request is merged only after a **repository owner** approves it ([CODEOWNERS](.github/CODEOWNERS)). Volunteers'
reviews come first and guide that decision. Nobody, owners included, pushes straight to `main`: every change is a pull request
that passes the checks.

## Becoming a reviewer or maintainer

- **Reviewer:** about 5 merged pull requests of good quality in one language, or a recommendation from that language's
  maintainer. The repository owners invite you.
- **Maintainer:** an active reviewer who has shown good judgement on wording and on how to treat people. Proposed by a
  maintainer or the repository owners. A language has at most 3 maintainers.
- **The first maintainer of a new language** is usually the person who brought the language. See
  [Adding a language](docs/adding-a-language.md).

## Decisions

- **Wording within a language:** the maintainer decides, guided by the [translation guide](docs/translation-guide.md)
  and the glossary. Disagreements are discussed in the pull request or an issue; if they don't settle, the maintainer
  decides, and a repository owner merges.
- **Glossary changes:** a pull request to `glossary/<code>.md`, reviewed by a maintainer of that language and approved by a
  repository owner.
- **Brand, legal, privacy and safety wording:** the repository owners has the final say in every language.
- **Language status** (`planned → active`): set by the repository owners. **Live** is counted, not set: 70 % of texts
  checked (`liveAt`), see [How it works](docs/how-it-works.md#when-a-language-goes-live--one-rule-for-every-language).
- **Process and tools:** proposed in an issue, decided by the core team.

## Staying active

People get busy, and that's fine. A maintainer or reviewer with no activity for **6 months** is moved to *emeritus*: still
credited, no review duties. Come back any time by asking in an issue.

## Credit

Everyone who has had a contribution merged is listed in [CREDITS.md](CREDITS.md) and in the app, under
More → Language → Translated by. Maintainers are named on the language's row in the [README](README.md#languages).

## Changes to this document

Proposed by pull request, approved by the repository owners.
