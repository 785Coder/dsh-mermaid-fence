# Contributing to dsh-mermaid-fence

Thanks for taking the time to contribute.

## Before you start

- **Bug reports and feature requests** → open an issue using one of the templates.
- **Security issues** → do **not** open a public issue. See [SECURITY.md](./SECURITY.md).
- **Questions** → open a discussion, or an issue with the `question` label.

## Development setup

```bash
git clone git@github.com:785Coder/dsh-mermaid-fence.git
cd dsh-mermaid-fence
```

The plugin is plain JavaScript. `index.js` and `client.js` need no build step.

### Linking into a DSH profile

```bash
dsh plugin --profile web add /absolute/path/to/dsh-mermaid-fence
```

With a `link:` install, every edit shows up after a page refresh. You only need to
restart `dsh web` when the client modules have to be re-assembled: on the first
install, or after changing `package.json`'s `dsh.client` block.

## Project layout

| Path | Role |
|---|---|
| `index.js` | Host side — serves the vendored Mermaid engine |
| `client.js` | Client side — the `conversation.chat.markdown.fence` layer |
| `cordis.patch.yml` | The bundle row DSH composes into the profile |
| `vendor/mermaid.js` | Pre-bundled Mermaid IIFE (committed — see below) |
| `scripts/build-vendor.sh` | Rebuilds `vendor/` from npm |

## Rebuilding the vendored engine

`vendor/` is committed so that installing never runs esbuild. Rebuild it only when
you bump Mermaid:

```bash
./scripts/build-vendor.sh 12.3.0
```

Then commit both `vendor/mermaid.js` and `vendor/mermaid.js.gz`.

> **Do not** use esbuild's `--global-name`. It wraps the module namespace as
> `{ default: … }`, so the browser reads `undefined` instead of the Mermaid
> object. The entry file assigns `globalThis.__dshMermaid` explicitly.

CI fails if the bundle stops assigning that global, or starts wrapping it.

## Checklist before opening a pull request

- [ ] `node --check index.js && node --check client.js` passes
- [ ] `npm pack --dry-run` lists the expected files and no `node_modules`
- [ ] `gzip -t vendor/mermaid.js.gz` passes (if you touched `vendor/`)
- [ ] The change works in a real DSH Web page, not just in isolation
- [ ] `README.md` and `README.zh.md` are updated for any behaviour change
- [ ] Commits follow [Conventional Commits](https://www.conventionalcommits.org/)

## Commit messages

```
<type>(<scope>): <subject>

<body>
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`.

## Pull request process

1. Fork the repository and create a branch off `main`.
2. Make your change, and add a test or a note on how you verified it.
3. Open the pull request and fill in the template.
4. Wait for CI, then merge with **Squash** — or **Rebase** for a series whose
   individual commits are worth keeping.

`main` is protected, so every change lands through a pull request.

### Required on `main`

| Rule | Setting | Effect |
|---|---|---|
| Pull request required | ✅ | Nothing is pushed to `main` directly |
| Required status checks | `Verify (Node 22)`, `Verify (Node 24)` | Both CI jobs must pass |
| Require branches to be up to date | ✅ | A stale branch is rejected until it rebases on `main` |
| Conversation resolution | ✅ | Every review comment must be resolved |
| Dismiss stale reviews | ✅ | A new commit invalidates earlier approvals |
| Force pushes | ❌ | `git push --force` is rejected |
| Branch deletion | ❌ | `main` cannot be deleted |
| Admin enforcement | ⚠️ Off | Maintainers can bypass; GitHub records each bypass |

### Merge strategy

| Method | Allowed | Why |
|---|---|---|
| **Squash merge** | ✅ | Default — one commit per pull request |
| **Rebase merge** | ✅ | For a series that deserves its own commits |
| **Merge commit** | ❌ | Keeps history linear, with no diamond graphs |
| **Delete branch on merge** | ✅ | The head branch is removed automatically |
| **Auto-merge** | ✅ | Merges as soon as the required checks pass |

## Code style

- ES modules, two-space indentation, no semicolons.
- JSDoc on every exported or non-obvious function.
- Comments explain **why**, not what.
- Keep the client bundle dependency-free. `react` is the only allowed import, and
  it is resolved through the module loader's `require`.

## License

By contributing, you agree that your contribution is licensed under the
[MIT License](./LICENSE).
