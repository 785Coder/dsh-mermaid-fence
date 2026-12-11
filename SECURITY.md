# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x | ✅ |

## Reporting a vulnerability

**Do not open a public issue for a security problem.**

Use GitHub's private vulnerability reporting instead:

1. Go to the [Security tab](https://github.com/785Coder/dsh-mermaid-fence/security).
2. Click **Report a vulnerability**.
3. Describe the issue, the impact, and the steps to reproduce it.

You can expect an initial response within **72 hours**. Please give a reasonable
window to ship a fix before any public disclosure.

## Threat model

This plugin renders **model output** in the browser, so anything an Assistant
reply can contain is treated as untrusted.

### The fence body

Mermaid parses the fence and generates SVG. The engine runs with
`securityLevel: 'strict'`, which sanitizes that SVG through DOMPurify before it
reaches the DOM. The markup is therefore injected with
`dangerouslySetInnerHTML` **after** sanitization, never before.

### The engine script

`index.js` serves a pre-bundled Mermaid engine over the profile's authenticated
fetch route. Because the route is registered through
`ctx.connection.fetch.register`, it inherits the session's access control rather
than being a public static path.

The engine is served with `X-Content-Type-Options: nosniff` and
`Cache-Control: public, max-age=31536000, immutable`. Each URL maps to one exact
set of bytes, so a rebuild has to ship a new package version.

### Resource limits

A diagram over **500 lines** or **25 000 characters** is not rendered. The layer
shows a notice and the source instead, which bounds the main-thread work a single
fence can request.

### Out of scope

- **A malicious DSH build.** The plugin trusts the host it is installed into.
- **A malicious `vendor/mermaid.js`.** It is committed and reviewed; verify it
  with `scripts/build-vendor.sh` if you do not trust the artifact.
- **Denial of service through many fences.** Each diagram is independent, so a
  reply with thousands of fences will be slow — as with any renderer.
