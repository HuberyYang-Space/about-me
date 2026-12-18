<script setup lang='ts' vapor>
import AiWeeklyIcon from '@about-me/assets/ai-weekly.svg'
import avatar from '@about-me/assets/avatar.webp'
import BlogIcon from '@about-me/assets/blog.svg'
import BookshelfIcon from '@about-me/assets/bookshelf.svg'
import EqualsIcon from '@about-me/assets/equals.svg'
import FitnessIcon from '@about-me/assets/fitness.svg'
import FlexIcon from '@about-me/assets/flex.svg'
import ForestIcon from '@about-me/assets/forest.svg'
import Icon1 from '@about-me/assets/icon1.svg'
import Icon2 from '@about-me/assets/icon2.svg'
import Icon3 from '@about-me/assets/icon3.svg'
import Icon4 from '@about-me/assets/icon4.svg'
import { contacts, socialLinks as links, siteLinks, userInfo } from '@about-me/profile'
import { enableSiteLinks } from '@about-me/profile/site-links'

const avatarFailed = shallowRef(false)
const siteIcons = {
  'blog': BlogIcon,
  'forest': ForestIcon,
  'ai-weekly': AiWeeklyIcon,
  'bookshelf': BookshelfIcon,
  'flex': FlexIcon,
  'fitness': FitnessIcon,
  'equals': EqualsIcon,
}
const icons = {
  1: Icon1,
  2: Icon2,
  3: Icon3,
  4: Icon4,
}
const socialLinks = links.map(link => ({ ...link, icon: icons[link.icon] }))

const playground = useTemplateRef<HTMLElement>('playground')
const night = shallowRef(document.documentElement.dataset.theme === 'dark')
const fallback = shallowRef(false)
const navigation = useTemplateRef<HTMLElement>('navigation')
const feedback = useTemplateRef<HTMLElement>('feedback')
const copyFailed = shallowRef(false)
const messageVisible = shallowRef(false)
let copyAttempt = 0
let feedbackTimer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  const dispose = enableSiteLinks()
  const header = navigation.value!
  const status = feedback.value!
  function positionFeedback() {
    const { right, bottom } = header.getBoundingClientRect()
    const offset = right > status.getBoundingClientRect().left
      ? Math.max(0, bottom)
      : 0
    status.style.setProperty('--nav-bottom', `${offset}px`)
  }
  const bounds = new ResizeObserver(positionFeedback)
  bounds.observe(document.documentElement)
  bounds.observe(header)
  bounds.observe(status)
  window.addEventListener('scroll', positionFeedback, { passive: true })

  let release: (() => void) | undefined
  const start = performance.now()
  // 先呈现真实卡片，装饰模块不进入首帧请求链。
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(async () => {
      try {
        const { mount } = await import('../playground/scene')
        if (playground.value?.isConnected)
          release = mount(playground.value, start, switchTheme)
      }
      catch {
        if (playground.value?.isConnected)
          fallback.value = true
      }
    })
  })

  // 移除节点后 getAnimations() 不再返回仍在计时的入场动画。
  onBeforeUnmount(() => {
    copyAttempt++
    clearTimeout(feedbackTimer)
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', positionFeedback)
    bounds.disconnect()
    release?.()
    release = undefined
    dispose()
  })
})

function switchTheme() {
  night.value = !night.value
  const theme = night.value ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('about-theme', theme)
  }
  catch {
    // 禁用本地存储时只改变当前页面。
  }
  return night.value
}

async function onCopyClick(type: 'mail' | 'phone') {
  const attempt = ++copyAttempt
  let failed = false

  try {
    await navigator.clipboard.writeText(userInfo[type])
  }
  catch {
    failed = true
  }

  // 权限弹窗可能让早一次操作更晚返回。
  if (attempt !== copyAttempt)
    return

  clearTimeout(feedbackTimer)
  copyFailed.value = failed
  messageVisible.value = true
  feedbackTimer = setTimeout(() => {
    messageVisible.value = false
  }, 2000)
}
</script>

<template>
  <header ref="navigation" class="page-header">
    <Navigater />
  </header>
  <div
    ref="feedback"
    role="status"
    class="copy-feedback"
    :class="{ 'is-visible': messageVisible, 'is-error': copyFailed }"
  >
    <span>{{ copyFailed ? '复制失败，请手动选择' : '拷贝成功' }}</span>
  </div>

  <div class="content">
    <div class="info_card">
      <div class="card">
        <div class="glass">
          <h1 class="title">
            {{ userInfo.name }}
          </h1>
          <div id="intro">
            <div>{{ userInfo.desc }}</div>
            <div>{{ userInfo.post }}</div>
            <div>{{ userInfo.hobby }}</div>
            <div>{{ userInfo.script }}</div>
            <div class="connection">
              与我联系
            </div>
            <div v-for="{ type, label, icon } in contacts" :key="type">
              <label class="contact">
                <button type="button" :aria-label="`复制${label} ${userInfo[type]}`" @click="onCopyClick(type)">
                  {{ icon }}
                </button>
                [<span class="mail">{{ userInfo[type] }}</span>]
              </label>
            </div>
          </div>
        </div>

        <div class="logo">
          <span v-for="key in 4" :key class="circle" :class="[`circle${key + 1}`]">
            <template v-if="key === 4">
              <span v-if="avatarFailed" aria-hidden="true">HY</span>
              <img v-else class="avatar" :src="avatar" width="65" height="65" alt="" @error="avatarFailed = true">
            </template>
          </span>
        </div>

        <div class="bottom">
          <div class="social-buttons-container">
            <a v-for="{ title, icon, size, url } in socialLinks" :key="title" :aria-label="title" :href="url" target="_blank" rel="noopener noreferrer">
              <i>
                <mark aria-hidden="true" />
                <component :is="icon" :width="size" :height="size" aria-hidden="true" />
              </i>
              <span aria-hidden="true"><b>{{ title }}</b></span>
            </a>
          </div>
          <div class="site-links">
            <a v-for="{ title, icon, url } in siteLinks" :key="title" :aria-label="title" :href="url" target="_blank" rel="noopener noreferrer">
              <i>
                <mark aria-hidden="true" />
                <component :is="siteIcons[icon]" :width="18" :height="18" aria-hidden="true" />
              </i>
              <span aria-hidden="true"><b>{{ title }}</b></span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div ref="playground" class="playground" />
  <button v-if="fallback" class="theme-fallback" type="button" role="switch" :aria-checked="night" @click="switchTheme">
    深色主题
  </button>
</template>
