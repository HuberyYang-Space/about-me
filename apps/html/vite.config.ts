import { readFileSync } from 'node:fs'
import { contacts, siteLinks, socialLinks, userInfo, versions } from '@about-me/profile'
import { defineConfig } from 'vite'
import { escapeHTML, homepage, publicDir } from '../../tooling/vite/homepage.ts'

function render(html: string) {
  const intro = [
    userInfo.desc,
    userInfo.post,
    userInfo.hobby,
    userInfo.script,
  ]
    .map(line => `<div>${escapeHTML(line)}</div>`)
    .join('')
  const buttons = contacts.map(({ type, label, icon }) =>
    `<div><label class="contact"><button type="button" aria-label="复制${label}" aria-describedby="${type}">${icon}</button> [<span class="mail" id="${type}">${escapeHTML(userInfo[type])}</span>]</label></div>`).join('')
  const socialButtons = socialLinks.map(renderLink)
  const sites = siteLinks.map(renderLink)
  const page = html.replace('__REACT__', versions.react).replace('__VUE__', versions.vue3)
  return page
    .replace('<!-- introduction -->', `${intro}<div class="connection">与我联系</div>${buttons}`)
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
  const tooltip = social
    ? ` title="${label}"`
    : ''
  const bubble = social
    ? ''
    : `<span aria-hidden="true">${label}</span>`
  return `<a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}"${tooltip}>${svg}${bubble}</a>`
}

export default defineConfig({
  publicDir,
  plugins: [
    homepage(render),
  ],
})
