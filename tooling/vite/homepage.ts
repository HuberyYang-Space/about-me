import type { Plugin } from 'vite'
import { fileURLToPath } from 'node:url'
import { userInfo } from '../../packages/profile/src/index.ts'

export const publicDir = fileURLToPath(new URL('../../packages/assets/public/', import.meta.url))

export function escapeHTML(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function homepage(render?: (html: string) => string): Plugin {
  return {
    name: 'homepage-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const path = context.server
          ? `/@fs/${fileURLToPath(new URL('../../packages/assets/src/', import.meta.url)).replaceAll('\\', '/')}`
          : '../../packages/assets/src/'
        const page = html.replaceAll('__ASSETS__/', path).replaceAll('__TITLE__', escapeHTML(userInfo.name))
        return render
          ? render(page)
          : page
      },
    },
  }
}
