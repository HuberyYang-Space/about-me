import { readFileSync } from 'node:fs'
import { profile, siteLinks, socialLinks, userInfo, versions } from '@about-me/profile'
import { defineConfig } from 'vite'
import { escapeHTML, homepage, publicDir } from '../../tooling/vite/homepage.ts'

function render(html: string) {
  const socialButtons = socialLinks.map(renderLink)
  const sites = siteLinks.map(renderLink)
  const page = html.replace('__REACT__', versions.react).replace('__VUE__', versions.vue3)
  return page
    .replace('__ROLE__', escapeHTML(profile.role))
    .replace('__MAIL__', escapeHTML(userInfo.mail))
    .replace('__PHONE__', escapeHTML(userInfo.phone))
    .replace('<!-- stack -->', profile.stack.map(escapeHTML).join(' &nbsp;/&nbsp; '))
    .replace('<!-- skills -->', profile.skills.map(escapeHTML).join('<span>·</span>'))
    .replace('<!-- interests -->', profile.interests.map(escapeHTML).join('<span>·</span>'))
    .replace('<!-- socials -->', socialButtons.join(''))
    .replace('<!-- sites -->', sites.join(''))
}

function renderLink(link: typeof socialLinks[number] | typeof siteLinks[number]) {
  const social = 'size' in link
  const size = social ? link.size : 18
  const icon = social
    ? `icon${link.icon}`
    : link.icon
  const svg = readFileSync(new URL(import.meta.resolve(`@about-me/assets/${icon}.svg`)), 'utf8')
    .replace('<svg ', `<svg width="${size}" height="${size}" aria-hidden="true" `)
  const label = escapeHTML(link.title)
  return `<a class="jump" href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}">${svg}<span aria-hidden="true"><b>${label}</b></span></a>`
}

export default defineConfig({
  publicDir,
  build: { modulePreload: false },
  plugins: [
    homepage(render),
    {
      // 单个独立入口没有预载依赖，直接引用产出的带哈希模块地址。
      name: 'desk-module-url',
      apply: 'build',
      enforce: 'pre',
      load(id) {
        if (!id.endsWith('/playground/scene.ts?url'))
          return
        const ref = this.emitFile({
          type: 'chunk',
          id: id.slice(0, -4),
          preserveSignature: 'strict',
        })
        return `export default import.meta.ROLLUP_FILE_URL_${ref}`
      },
    },
  ],
})
