# dsh-mermaid-fence

English | [简体中文](./README.zh.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Render Mermaid fences (`mermaid` or `mmd`) in [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web chat as SVG diagrams, right where they are — instead of moving them to the end of the reply.

## Install

From GitHub:

```bash
dsh plugin --profile web add github:785Coder/dsh-mermaid-fence
```

Or clone it first:

```bash
git clone git@github.com:785Coder/dsh-mermaid-fence.git
dsh plugin --profile web add ./dsh-mermaid-fence
```

You can also use the GUI: **Plugins** → **Add plugin**, then pick the directory.

Restart `dsh web` once after the first install — the client modules are assembled when the process starts — then refresh the browser page.

### Requirements

| Item | Version |
|---|---|
| DSH | ≥ 0.2.2-rc.2 |
| Node | ≥ 22 |

## Usage

Write a Mermaid fence in an Assistant reply:

````markdown
```mermaid
graph TD
  A[Start] --> B{Check}
  B -->|Yes| C[Done]
  B -->|No| B
```
````

While the reply streams, you see the plain code block. Once the message finishes, the fence is replaced by the rendered diagram.

Both `mermaid` and `mmd` work as the language.

### Supported diagram types

Every Mermaid 12 diagram type works: flowchart, sequence, class, state, ER, gantt, pie, mindmap, timeline, git graph, journey, quadrant, requirement, C4, sankey, xychart, block, packet, kanban, architecture, radar, and treemap.

## How it works

| Side | File | Role |
|---|---|---|
| Host | `index.js` | Serves the bundled Mermaid engine at `GET /api/mermaid-fence/engine.js` (gzip, immutable cache) |
| Client | `client.js` | Registers a language layer for `mermaid` / `mmd` in `conversation.chat.markdown.fence` |

The engine is **lazily loaded** — a page with no diagrams never downloads it. The bundle is 5.2 MB raw and 1.5 MB gzipped, then cached by the browser after the first diagram.

Rendering happens **entirely in the browser**. The Host side just sends the file; Mermaid parses the fence and builds the SVG.

### Scope

Only **Assistant replies** (and anything else that renders Markdown through `MarkdownText`) get diagrams. **User messages** go through `UserText` and render as plain text, so a Mermaid fence you type stays a code block. Reasoning blocks share the same fence slot and do render.

## Behaviour

| Situation | Result |
|---|---|
| Reply is streaming | Plain code block (a partial diagram is invalid syntax) |
| Message finished, valid syntax | SVG diagram |
| Message finished, invalid syntax | Red error box with the message and the source, still selectable and copyable |
| Fence over 500 lines or 25 000 characters | A notice instead of the diagram (one that big freezes the tab) |
| Theme flipped | Diagram re-renders with the new palette |

## Security

The engine runs with `securityLevel: 'strict'`, so the SVG it generates is sanitized by DOMPurify before it reaches the DOM. Diagrams are model output and are always treated as untrusted.

## Development

```bash
# Rebuild the vendored engine for a specific Mermaid version
./scripts/build-vendor.sh 12.3.0

# Or through npm
npm run build:vendor -- 12.3.0
```

The script re-bundles `mermaid` as a self-contained IIFE that assigns `globalThis.__dshMermaid`, then writes a pre-compressed `.gz` next to it. The Host side prefers the gzip copy and falls back to the raw file when the client does not accept gzip.

> **Do not** use esbuild's `--global-name`. It wraps the module namespace as `{ default: … }`, so the browser reads `undefined` instead of the Mermaid object. Assign the global yourself in the entry file.

The engine is served with `Cache-Control: immutable`, but the Host side caches the bytes and invalidates them by file modification time — so rebuilding `vendor/` reaches the browser after a page refresh, with no restart.

## Known limitations

- **One request for the whole engine.** Mermaid lazy-loads each diagram type through dynamic `import()`, and the IIFE format inlines them all, so every type ships in the single 5.2 MB file. Splitting it up would need a wildcard Host route, which the fetch registry does not support.
- **No export.** There is no PNG/SVG download button yet.
- **Assistant replies only.** See [Scope](#scope).

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the development setup and the pull-request checklist, and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) for the community standards.

- **Security issues** — report them privately, see [SECURITY.md](./SECURITY.md).
- **Bugs and feature requests** — use the [issue templates](https://github.com/785Coder/dsh-mermaid-fence/issues/new/choose).

## License

[MIT](./LICENSE) © 2026 785Coder

This project bundles [Mermaid](https://github.com/mermaid-js/mermaid) (MIT) and its dependencies. See `vendor/mermaid.js` for the bundled license notices.
