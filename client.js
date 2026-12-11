/**
 * Browser half of the Mermaid fence bundle.
 *
 * Registers a language layer into Chat's `conversation.chat.markdown.fence`
 * slot so every ```mermaid / ```mmd fence in an Assistant reply renders as an
 * SVG diagram in place. While the reply streams the layer renders the plain
 * code block, because a partial diagram is invalid syntax and would flash an
 * error on every chunk.
 *
 * The Mermaid engine itself is a separate lazily-loaded script served by the
 * Host half: a page with no diagrams never downloads it.
 */

window.__ModuleLoader__.load({
  id: 'dsh-mermaid-fence',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Fence languages this layer claims; `mmd` is the community alias. */
    const FENCE_KEYS = ['mermaid', 'mmd']

    /** Beyond this a diagram freezes the tab, so the layer shows the source instead. */
    const MAX_LINES = 500
    const MAX_CHARS = 25_000

    /** Route the Host half serves the engine on, relative to the app root. */
    const ENGINE_PATH = 'api/mermaid-fence/engine.js'

    /**
     * Resolve the engine URL against the document base.
     *
     * `document.baseURI` is the app root in the Web client, but it is `file://`
     * in a Desktop shell; a `file://` base would make the script tag a local
     * resource request, which the page is not allowed to make. Fall back to the
     * page origin whenever the base is not an HTTP(S) URL.
     * @returns {string} an absolute HTTP(S) URL for the engine script.
     */
    function resolveEngineUrl() {
      const base = document.baseURI
      if (/^https?:/u.test(base)) return new URL(ENGINE_PATH, base).href
      return new URL(ENGINE_PATH, `${window.location.origin}/`).href
    }

    const ENGINE_URL = resolveEngineUrl()

    /** Shared engine load; every mounted diagram awaits the same script. */
    let enginePromise

    /** Shared initialization; re-run when the theme flips so colors follow. */
    let initializedFor

    /**
     * Read one DSH theme token, falling back when the variable is unset.
     * @param {string} name - CSS custom property name.
     * @param {string} fallback - value used when the property is empty.
     * @returns {string} the resolved color or fallback.
     */
    function token(name, fallback) {
      const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
      return value === '' ? fallback : value
    }

    /**
     * Whether the document currently renders the dark palette.
     * @returns {boolean} true for the dark theme.
     */
    function isDark() {
      const root = document.documentElement
      const explicit = root.dataset.theme ?? root.getAttribute('data-color-scheme')
      if (explicit !== null && explicit !== undefined && explicit !== '') return explicit.includes('dark')
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches === true
    }

    /**
     * Build the Mermaid theme variables from DSH's own tokens so diagrams sit
     * in the same palette as the surrounding prose.
     * @returns {object} `initialize` theme options.
     */
    function themeOptions() {
      return {
        theme: isDark() ? 'dark' : 'base',
        themeVariables: {
          fontFamily: token('--dsw-font-markdown', 'system-ui, sans-serif'),
          fontSize: token('--dsw-font-size-markdown', '14px'),
          primaryColor: token('--dsw-alias-bg-l2', '#f5f5f5'),
          primaryTextColor: token('--dsw-alias-text-l1', '#1a1a1a'),
          primaryBorderColor: token('--dsw-alias-border-l2', '#e0e0e0'),
          secondaryColor: token('--dsw-alias-bg-l3', '#fafafa'),
          tertiaryColor: token('--dsw-alias-bg-l1', '#ffffff'),
          lineColor: token('--dsw-alias-border-l2', '#e0e0e0'),
          textColor: token('--dsw-alias-text-l1', '#1a1a1a'),
          background: 'transparent',
        },
      }
    }

    /**
     * Load and initialize the engine, re-initializing when the theme changed.
     * @returns {Promise<object>} the Mermaid module default export.
     */
    function getMermaid() {
      enginePromise ??= new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = ENGINE_URL
        script.async = true
        script.crossOrigin = 'anonymous'
        script.onload = () => {
          // The bundle assigns the Mermaid object itself; a `{ default: … }`
          // namespace is also accepted so a rebuild with `--global-name` keeps
          // working instead of failing at render time.
          const loaded = window.__dshMermaid
          const engine = loaded !== null && typeof loaded === 'object' && typeof loaded.render !== 'function'
            ? loaded.default
            : loaded
          if (engine === undefined || engine === null || typeof engine.render !== 'function') {
            const shape = loaded === undefined ? 'undefined' : Object.keys(loaded).slice(0, 8).join(', ')
            reject(new Error(`Mermaid 引擎已加载但没有 render()，导出形状: ${shape}`))
            return
          }
          resolve(engine)
        }
        script.onerror = () => reject(new Error(`无法加载 Mermaid 引擎：${ENGINE_URL}`))
        document.head.appendChild(script)
      })

      return enginePromise.then(engine => {
        const signature = isDark() ? 'dark' : 'light'
        if (initializedFor !== signature) {
          engine.initialize({
            startOnLoad: false,
            // `strict` sanitizes the generated SVG through DOMPurify, which is
            // what makes the innerHTML injection below safe for model output.
            securityLevel: 'strict',
            ...themeOptions(),
          })
          initializedFor = signature
        }
        return engine
      })
    }

    /** Injected once; the layer owns no stylesheet of its own otherwise. */
    const STYLE_ID = 'dsh-mermaid-fence'
    const CSS = `
      .dsh-mermaid-fence { display: flex; justify-content: center; overflow-x: auto; padding: 12px 0; }
      .dsh-mermaid-fence > svg { max-width: 100%; height: auto; }
      .dsh-mermaid-fence__skeleton {
        width: 100%; height: 180px; border-radius: 6px;
        background: var(--dsw-alias-bg-l2, #f5f5f5); animation: dsh-mermaid-pulse 1.6s ease-in-out infinite;
      }
      @keyframes dsh-mermaid-pulse { 0%, 100% { opacity: 1 } 50% { opacity: .55 } }
      .dsh-mermaid-fence__notice { margin: 0; padding: 6px 0; color: var(--dsw-alias-text-l2, #666); font-size: 13px; }
      .dsh-mermaid-fence__error {
        display: flex; flex-direction: column; gap: 8px; padding: 12px;
        border: 1px solid var(--dsw-alias-error-border, #f5c2c2); border-radius: 6px;
        background: var(--dsw-alias-error-bg, #fdf2f2);
      }
      .dsh-mermaid-fence__error-title {
        display: flex; align-items: center; gap: 6px; margin: 0;
        color: var(--dsw-alias-error-text, #b3261e); font-weight: 600; font-size: 13px;
      }
      .dsh-mermaid-fence__error-dot {
        width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-error-text, #b3261e);
      }
      .dsh-mermaid-fence__error-message {
        margin: 0; color: var(--dsw-alias-text-l2, #666); font-size: 12px;
        word-break: break-word; white-space: pre-wrap;
      }
      .dsh-mermaid-fence__source {
        margin: 0; overflow-x: auto; padding: 8px; border-radius: 4px;
        background: var(--dsw-alias-bg-l2, #f5f5f5);
        font-family: var(--dsw-font-mono, ui-monospace, monospace); font-size: 12px;
      }
    `

    /** Install the layer stylesheet once per document. */
    function ensureStyle() {
      if (document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`) !== null) return
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-mermaid-fence'
      tag.dataset.pluginCss = STYLE_ID
      tag.textContent = CSS
      document.head.appendChild(tag)
    }

    /**
     * Render one settled diagram.
     * @param {{ code: string }} props - the fence body.
     * @returns {object} the diagram, a skeleton, or a failure report.
     */
    function MermaidDiagram({ code }) {
      const rawId = React.useId()
      // Mermaid writes the id into the SVG document, so it must be a valid
      // XML name: React's `:r1:` spelling is not.
      const id = `dsh-mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/gu, '')}`
      const [state, setState] = React.useState({ status: 'loading' })

      React.useEffect(() => {
        if (code.length > MAX_CHARS || code.split('\n').length > MAX_LINES) {
          setState({ status: 'too-large' })
          return undefined
        }

        let cancelled = false
        setState({ status: 'loading' })

        getMermaid()
          .then(engine => engine.render(id, code))
          .then(result => {
            if (!cancelled) setState({ status: 'ready', svg: result.svg })
          })
          .catch(error => {
            if (cancelled) return
            setState({ status: 'error', message: error instanceof Error ? error.message : String(error) })
          })

        return () => { cancelled = true }
      }, [code, id])

      if (state.status === 'too-large') {
        return h('p', { className: 'dsh-mermaid-fence__notice', role: 'status' },
          `图表过大（超过 ${MAX_LINES} 行或 ${MAX_CHARS} 字符），已跳过渲染`)
      }

      if (state.status === 'error') {
        // Never drop the content silently: the source stays selectable and copyable.
        return h('div', { className: 'dsh-mermaid-fence__error', role: 'alert' },
          h('p', { className: 'dsh-mermaid-fence__error-title' },
            h('span', { className: 'dsh-mermaid-fence__error-dot', 'aria-hidden': 'true' }),
            'Mermaid 渲染失败'),
          h('p', { className: 'dsh-mermaid-fence__error-message' }, state.message),
          h('pre', { className: 'dsh-mermaid-fence__source' }, h('code', null, code)))
      }

      if (state.status === 'loading') {
        return h('div', {
          className: 'dsh-mermaid-fence__skeleton',
          'aria-busy': 'true',
          'aria-label': '正在渲染图表',
        })
      }

      // `securityLevel: 'strict'` sanitized this markup when Mermaid produced it.
      return h('div', {
        className: 'dsh-mermaid-fence',
        dangerouslySetInnerHTML: { __html: state.svg },
      })
    }

    /**
     * Chat's language layer: show the diagram once settled, the source while streaming.
     * @param {object} props - the fence, its streaming state, and the inner code block.
     * @returns {object} the diagram, or the inner code block while streaming.
     */
    function MermaidFence({ code, streaming, children }) {
      React.useEffect(() => { ensureStyle() }, [])
      return streaming ? children : h(MermaidDiagram, { code })
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        for (const key of FENCE_KEYS) {
          ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
            name: 'conversation.chat.markdown.fence',
            key,
            id: `dsh-mermaid-fence/${key}`,
          }, MermaidFence))
        }
      },
    }
  },
})
