## What does this change?

<!-- One or two sentences. Link the issue it closes: "Closes #12". -->

## Why?

<!-- The problem this solves. What broke, or what was missing? -->

## How was it verified?

<!--
List what you actually did. "Works in isolation" is not verification — the
plugin runs inside a real DSH Web page.
-->

- [ ] `node --check index.js && node --check client.js`
- [ ] `npm pack --dry-run` lists the expected files and no `node_modules`
- [ ] Rendered a diagram in a real DSH Web page (describe the fence)
- [ ] Tested the error path (invalid Mermaid syntax)
- [ ] `gzip -t vendor/mermaid.js.gz` (only if `vendor/` changed)

## Screenshots

<!-- Before and after for any visual change. Delete this section if it does not apply. -->

## Checklist

- [ ] `README.md` and `README.zh.md` updated for any behaviour change
- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/)
- [ ] No new runtime dependency added to the client bundle
