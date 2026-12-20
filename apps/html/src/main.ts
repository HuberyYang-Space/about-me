import { enableSiteLinks } from '@about-me/profile/site-links'
import sceneUrl from './playground/scene.ts?url'
import '@about-me/styles/layout.css'
import '@about-me/styles/feedback.css'
import './main.scss'

enableSiteLinks()

const avatar = document.querySelector<HTMLImageElement>('img.avatar')!
function showInitials() {
  avatar.remove()
}
avatar.addEventListener('error', showInitials, { once: true })
if (avatar.complete && !avatar.naturalWidth)
  showInitials()

const navigation = document.querySelector('nav')!
const feedback = document.querySelector<HTMLElement>('.copy-feedback')!
const message = feedback.querySelector('span')!
let attempt = 0
let timer: number | undefined

function positionFeedback() {
  const nav = navigation.getBoundingClientRect()
  const left = feedback.getBoundingClientRect().left
  feedback.style.setProperty('--nav-bottom', `${nav.right > left
    ? nav.bottom
    : 0}px`)
}

const observer = new ResizeObserver(positionFeedback)
observer.observe(navigation)
observer.observe(feedback)
window.addEventListener('resize', positionFeedback)
window.addEventListener('scroll', positionFeedback, { passive: true })

async function copy(value: string) {
  const current = ++attempt
  let failed = false
  try {
    await navigator.clipboard.writeText(value)
  }
  catch {
    failed = true
  }
  // 先发起的权限请求可能更晚返回。
  if (current !== attempt)
    return

  window.clearTimeout(timer)
  message.textContent = failed ? '复制失败，请手动选择' : '拷贝成功'
  feedback.classList.toggle('is-error', failed)
  positionFeedback()
  feedback.classList.add('is-visible')
  timer = window.setTimeout(() => feedback.classList.remove('is-visible'), 2000)
}

for (const button of document.querySelectorAll<HTMLButtonElement>('.contact button')) {
  const value = button.querySelector('.mail')!.textContent!
  button.addEventListener('click', () => copy(value))
}

const card = document.querySelector('article')!
const portrait = document.querySelector<HTMLButtonElement>('.portrait')!
const dyes = [
  ...document.querySelectorAll<HTMLButtonElement>('.dye button'),
]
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
