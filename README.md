# dsh-mermaid-fence

English | [简体中文](./README.zh.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Render ```` ```mermaid ```` and ```` ```mmd ```` fences in [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web chat as inline SVG diagrams, **in place** — not appended at the end of the turn.

## Install

From GitHub:

```bash
dsh plugin --profile web add github:785Coder/dsh-mermaid-fence
```

From a local checkout:

```bash
git clone git@github.com:785Coder/dsh-mermaid-fence.git
dsh plugin --profile web add ./dsh-mermaid-fence
```

Or through the GUI: **Plugins** → **Add plugin** → pick the directory.

Restart `dsh web` once after the first install (the client-module graph is composed at process start), then refresh the browser page.

### Requirements

| Item | Version |
|---|---|
| DSH | ≥ 0.2.2-rc.2 |
| Node | ≥ 22 |

## Usage

Send an Assistant reply containing a Mermaid fence:

````markdown
```mermaid
graph TD
  A[开始] --> B{判断}
  B -->|是| C[结束]
  B -->|否| B
```
````

While the reply streams, the plain code block shows. When the message settles the fence is replaced by the rendered diagram.

Both `mermaid` and `mmd` are claimed as fence languages.

### Supported diagram types

All Mermaid 12 diagram types work — flowchart, sequence, class, state, ER, gantt, pie, mindmap, timeline, git graph, journey, quadrant, requirement, C4, sankey, xychart, block, packet, kanban, architecture, radar, treemap.

## How it works

| Half | File | Role |
|---|---|---|
| Host | `index.js` | Serves the pre-bundled Mermaid engine at `GET /api/mermaid-fence/engine.js` (gzip, immutable cache) |
| Client | `client.js` | Registers a language layer into `conversation.chat.markdown.fence` for `mermaid` / `mmd` |

The engine is **lazily loaded**: a page with no diagrams never downloads it. The 5.2 MB raw bundle is 1.5 MB gzipped and cached immutably after the first diagram.

Rendering is **entirely client-side**. The Host half is a static file server; Mermaid parses the fence and produces the SVG in the browser.

### Scope

Only **Assistant replies** (and anything else that renders Markdown through `MarkdownText`) get diagrams. **User messages** are rendered as plain text by `UserText`, so a Mermaid fence you type stays a code block. Reasoning blocks share the same fence slot and do render.

## Behaviour

| Situation | Result |
|---|---|
| Streaming reply | Plain code block (a partial diagram is invalid syntax) |
| Settled, valid syntax | SVG diagram |
| Settled, invalid syntax | Red error row: message + the source, still selectable and copyable |
| Fence larger than 500 lines / 25 000 chars | Notice, source not rendered (a diagram that size freezes the tab) |
| Theme flip | Diagram re-renders with the new palette |

## Security

The engine runs with `securityLevel: 'strict'`, which sanitizes the generated SVG through DOMPurify before it reaches the DOM. Diagrams are model output and are treated as untrusted.

## Development

```bash
# Rebuild the vendored engine for a specific Mermaid version
./scripts/build-vendor.sh 12.3.0

# Or via npm
npm run build:vendor -- 12.3.0
```

That re-bundles `mermaid` as a self-contained IIFE that assigns `globalThis.__dshMermaid`, then writes a pre-compressed `.gz` beside it. The Host half serves the gzip copy and falls back to the raw file when the client does not accept gzip.

> **Do not** use esbuild's `--global-name`: it wraps the module namespace as `{ default: … }`, and the browser half then reads `undefined` instead of the Mermaid object. Assign the global explicitly in the entry file.

The engine is served with `Cache-Control: immutable`, but the Host half keys its byte cache on the file's `mtime` — so rebuilding `vendor/` reaches the browser after a page refresh, without restarting `dsh web`.

## Known limitations

- **One request for the whole engine.** Mermaid lazy-loads its diagram types through dynamic `import()`; the IIFE format inlines them, so every diagram ships in the single 5.2 MB file. Splitting would need a wildcard Host route, which the fetch registry does not offer.
- **No export.** There is no PNG/SVG download action yet.
- **Assistant replies only.** See [Scope](#scope).

## License

[MIT](./LICENSE) © 2026 785Coder

Bundles [Mermaid](https://github.com/mermaid-js/mermaid) (MIT) and its dependencies. See `vendor/mermaid.js` for the bundled license notices.

## Branch protection & merge strategy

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

### Commit messages

[Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`, `ci`.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](./CONTRIBUTING.md) for the development setup and the pull-request checklist, and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) for the community standards.

- **Security issues** — report privately, see [SECURITY.md](./SECURITY.md).
- **Bugs and features** — use the [issue templates](https://github.com/785Coder/dsh-mermaid-fence/issues/new/choose).

