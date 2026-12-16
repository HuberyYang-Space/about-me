import { readFileSync } from 'node:fs'
import { contacts, socialLinks, userInfo, versions } from '@about-me/profile'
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
  const links = socialLinks.map(({ title, url, size, icon }) => {
    const svg = readFileSync(new URL(import.meta.resolve(`@about-me/assets/icon${icon}.svg`)), 'utf8')
      .replace('<svg ', `<svg width="${size}" height="${size}" aria-hidden="true" `)
    return `<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(title)}" title="${escapeHTML(title)}">${svg}</a>`
  }).join('')
  return html.replace('__REACT__', versions.react).replace('__VUE__', versions.vue3).replace('<!-- introduction -->', `${intro}<div class="connection">与我联系</div>${buttons}`).replace('<!-- socials -->', links)
}

export default defineConfig({
  publicDir,
  plugins: [
    homepage(render),
  ],
})
