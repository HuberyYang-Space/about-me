import { createFeedback } from '@about-me/profile/clipboard'
import { enableSiteLinks } from '@about-me/profile/site-links'
import sceneUrl from './playground/scene.ts?url'
import '@about-me/styles/layout.css'
import '@about-me/styles/feedback.css'
import './main.scss'

enableSiteLinks()

const avatar = document.querySelector<HTMLImageElement>('img.avatar')!
avatar.onerror = () => avatar.remove()
if (avatar.complete && !avatar.naturalWidth)
  avatar.remove()

const { copy } = createFeedback(document.querySelector('nav')!, document.querySelector('.copy-feedback')!)
for (const button of document.querySelectorAll<HTMLButtonElement>('.contact button')) {
  const value = button.querySelector('.mail')!.textContent!
  button.onclick = () => copy(value)
}

const card = document.querySelector('article')!
const portrait = document.querySelector<HTMLButtonElement>('.portrait')!
const dyes = document.querySelectorAll<HTMLButtonElement>('.dye button')
const settings = document.documentElement.dataset
let mode = settings.desk || 'd0'

function paint(next: string) {
  mode = settings.desk = next
  dyes.forEach((button, i) => {
    button.disabled = false
    button.ariaPressed = String(i === Number(mode[1]))
    button.ariaLabel = (mode[0] === 'n'
      ? ['星夜紫', '莓果红', '深海绿']
      : ['蓝莓紫', '蜜桃粉', '薄荷绿'])[i]
  })
}
paint(mode)
function change(next: string) {
  paint(next)
  try {
    localStorage.desk = mode
  }
  catch { /* 隐私模式下只保留本页配色。 */ }
}
let motion: ((el?: HTMLElement) => void) | undefined
function recolor(el: HTMLElement) {
  change(mode[0] + (Number(mode[1]) + 1) % 3)
  motion?.(el)
}
portrait.disabled = false
portrait.onclick = () => recolor(portrait)
dyes.forEach((button, i) => button.onclick = () => {
  change(mode[0] + i)
  motion?.()
})
// 连续两帧仍可能早于首次绘制。未上报绘制时序的浏览器只等待有限帧。
let frames = 0
async function decorate() {
  if (!performance.getEntriesByType('paint').length && ++frames < 6) {
    requestAnimationFrame(decorate)
    return
  }
  try {
    const { mount }: typeof import('./playground/scene') = await import(/* @vite-ignore */ sceneUrl)
    motion = mount(card, portrait, () => change((mode[0] === 'd'
      ? 'n'
      : 'd') + mode[1]), recolor)
  }
  catch {
    // 独立装饰分块失败不影响名片。
  }
}
requestAnimationFrame(decorate)
