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

const navigation = useTemplateRef<HTMLElement>('navigation')
const feedback = useTemplateRef<HTMLElement>('feedback')
const { right: navRight, bottom: navBottom } = useElementBounding(navigation)
const { left: messageLeft } = useElementBounding(feedback)
const copyFailed = shallowRef(false)
const messageVisible = shallowRef(false)
let copyAttempt = 0
let feedbackTimer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  const dispose = enableSiteLinks()
  onUnmounted(dispose)
})

onUnmounted(() => {
  copyAttempt++
  clearTimeout(feedbackTimer)
})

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
    :style="{ '--nav-bottom': `${navRight > messageLeft ? navBottom : 0}px` }"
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
              <i><component :is="icon" :width="size" :height="size" aria-hidden="true" /></i>
              <span aria-hidden="true"><b>{{ title }}</b></span>
            </a>
          </div>
          <div class="site-links">
            <a v-for="{ title, icon, url } in siteLinks" :key="title" :aria-label="title" :href="url" target="_blank" rel="noopener noreferrer">
              <i><component :is="siteIcons[icon]" :width="18" :height="18" aria-hidden="true" /></i>
              <span aria-hidden="true"><b>{{ title }}</b></span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
