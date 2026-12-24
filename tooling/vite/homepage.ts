import type { Plugin } from 'vite'
import { basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { profile, userInfo } from '../../packages/profile/src/index.ts'
import { homepagePwa } from '../pwa/plugin.ts'

export const publicDir = fileURLToPath(new URL('../../packages/assets/public/', import.meta.url))

export function escapeHTML(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function homepage(render?: (html: string) => string): Plugin[] {
  const template: Plugin = {
    name: 'homepage-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const path = context.server
          ? `/@fs/${fileURLToPath(new URL('../../packages/assets/src/', import.meta.url)).replaceAll('\\', '/')}`
          : '../../packages/assets/src/'
        const site = basename(dirname(context.filename))
        const page = html
          .replace(/<html\b/i, `<html data-site="${escapeHTML(site)}"`)
          .replaceAll('__ASSETS__/', path)
          .replaceAll('__TITLE__', () => escapeHTML(userInfo.name))
          .replaceAll('__DESCRIPTION__', () => escapeHTML(`${profile.role} ${userInfo.name} 的个人主页，包含技术方向、兴趣爱好和社交链接。`))
        return render
          ? render(page)
          : page
      },
    },
  }
  return [
    template,
    homepagePwa(),
  ]
}
