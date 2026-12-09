# Security

## Reporting a problem

**Please don't open a public issue for security problems.**

Email **hello@goreachy.com** with the subject "Security" and tell us:
- what you found, and where (file, line, pull request or text id);
- how it could be misused;
- how to reproduce it, if it applies.

We confirm within **3 working days** and keep you updated until it's fixed. Tell us if you'd like to be credited.

## What counts here

- A translation that hides a link, a phone number, a payment request or misleading instructions (for example, telling
  drivers to pay a fine somewhere else).
- A way to make the checks pass with a broken or harmful file.
- Anything in this repository that reveals private information.

Problems in the Reachy app or website itself are welcome at the same address.

## How we protect the app

- Translations are **data only**. The app never runs anything from them.
- Every pull request is checked by machine (no links or HTML that aren't in the English, placeholders kept, file format
  valid) reviewed by a native speaker, and approved by a repository owner before it can be merged. Sensitive texts need both,
  enforced by a check.
- Only the repository owners can change the tools, the checks and the source texts.
- Texts reach the app in builds we test first. Nothing is downloaded by the app while it runs.
