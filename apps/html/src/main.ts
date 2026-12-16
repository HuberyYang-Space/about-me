import { enableSiteLinks } from '@about-me/profile/site-links'
import '@about-me/styles/index.css'
import './main.scss'

enableSiteLinks()

const avatar = document.querySelector<HTMLImageElement>('img.avatar')!
function showInitials() {
  const fallback = document.createElement('span')
  fallback.textContent = 'HY'
  fallback.setAttribute('aria-hidden', 'true')
  avatar.replaceWith(fallback)
}
avatar.addEventListener('error', showInitials, { once: true })
if (avatar.complete && !avatar.naturalWidth)
  showInitials()

const navigation = document.querySelector<HTMLElement>('.page-header')!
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

for (const label of document.querySelectorAll<HTMLLabelElement>('.contact')) {
  const button = label.querySelector('button')!
  const value = label.querySelector('.mail')!.textContent!
  button.addEventListener('click', () => copy(value))
}
