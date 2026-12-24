import type { Plugin } from 'vite'
import { basename } from 'node:path'
import { resources } from './resources.ts'

export function homepagePwa(): Plugin {
  let bundle: Awaited<ReturnType<typeof resources>>
  return {
    name: 'homepage-pwa',
    apply: (_, env) => !env.isPreview,
    async configResolved(config) {
      bundle = await resources(basename(config.root))
    },
    generateBundle() {
      for (const [name, source] of bundle.files)
        this.emitFile({ type: 'asset', fileName: bundle.base.slice(1) + name, source })
    },
    configureServer(server) {
      server.middlewares.use(bundle.base, (req, res, next) => {
        const file = (req.url ?? '').split('?')[0].slice(1)
        const bytes = bundle.files.get(file)
        if (!bytes)
          return next()
        const mime = file.endsWith('.svg')
          ? 'image/svg+xml'
          : file.endsWith('.png')
            ? 'image/png'
            : 'application/manifest+json'
        res.setHeader('Content-Type', mime)
        res.end(bytes)
      })
    },
    transformIndexHtml(html) {
      return html.replace('</head>', `  ${bundle.head}\n  </head>`)
    },
  }
}
