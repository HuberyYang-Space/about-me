import AiWeeklyIcon from '@about-me/assets/ai-weekly.svg?react'
import avatar from '@about-me/assets/avatar.webp'
import BlogIcon from '@about-me/assets/blog.svg?react'
import BookshelfIcon from '@about-me/assets/bookshelf.svg?react'
import EqualsIcon from '@about-me/assets/equals.svg?react'
import FitnessIcon from '@about-me/assets/fitness.svg?react'
import FlexIcon from '@about-me/assets/flex.svg?react'
import ForestIcon from '@about-me/assets/forest.svg?react'
import Icon1 from '@about-me/assets/icon1.svg?react'
import Icon2 from '@about-me/assets/icon2.svg?react'
import Icon3 from '@about-me/assets/icon3.svg?react'
import Icon4 from '@about-me/assets/icon4.svg?react'
import { contacts, socialLinks as links, siteLinks, userInfo } from '@about-me/profile'
import { enableSiteLinks } from '@about-me/profile/site-links'
import { useLayoutEffect, useRef, useState } from 'react'
import Footer from '~/components/Footer'
import LetterGlitch from '~/components/LetterGlitch'
import Navigater from '~/components/Navigater/Navigater'
import './App.css'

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
const socialLinks = links.map(link => ({ ...link, Icon: icons[link.icon] }))

function Profile() {
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [notice, setNotice] = useState({ visible: false, failed: false })
  const copyRef = useRef<{ attempt: number, timer?: number }>({ attempt: 0 })
  const headerRef = useRef<HTMLElement>(null)
  const messageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(enableSiteLinks, [])

  useLayoutEffect(() => {
    const pending = copyRef.current
    const header = headerRef.current!
    const message = messageRef.current!
    function position() {
      const nav = header.getBoundingClientRect()
      message.style.setProperty('--nav-bottom', `${nav.right > message.getBoundingClientRect().left
        ? nav.bottom
        : 0}px`)
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(header)
    observer.observe(message)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position)
      pending.attempt++
      window.clearTimeout(pending.timer)
    }
  }, [])

  async function copy(type: 'mail' | 'phone') {
    const pending = copyRef.current
    const current = ++pending.attempt
    let failed = false
    try {
      await navigator.clipboard.writeText(userInfo[type])
    }
    catch {
      failed = true
    }
    // 权限请求可能晚于下一次点击或组件卸载返回。
    if (current !== pending.attempt)
      return
    window.clearTimeout(pending.timer)
    setNotice({ visible: true, failed })
    pending.timer = window.setTimeout(setNotice, 2000, { visible: false, failed })
  }

  return (
    <main>
      <header ref={headerRef} className="page-header"><Navigater /></header>
      <div className={`copy-feedback${notice.visible ? ' is-visible' : ''}${notice.failed ? ' is-error' : ''}`} ref={messageRef} role="status">
        <span>{notice.failed ? '复制失败，请手动选择' : '拷贝成功'}</span>
      </div>
      <div className="content">
        <div className="info_card">
          <div className="card">
            <div className="glass">
              <h1 className="title">{userInfo.name}</h1>
              <div id="intro">
                <div>{userInfo.desc}</div>
                <div>{userInfo.post}</div>
                <div>{userInfo.hobby}</div>
                <div>{userInfo.script}</div>
                <div className="connection">
                  与我联系
                </div>
                {contacts.map(({ type, label, icon }) => (
                  <div key={type}>
                    <label className="contact">
                      <button aria-label={`复制${label}`} type="button" aria-describedby={type} onClick={() => copy(type)}>{icon}</button>
                      {' '}
                      [
                      <span className="mail" id={type}>{userInfo[type]}</span>
                      ]
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="logo">
              <span className="circle circle2" />
              <span className="circle circle3" />
              <span className="circle circle4" />
              <span className="circle circle5">
                {avatarFailed
                  ? <span aria-hidden="true">HY</span>
                  : <img className="avatar" src={avatar} width="65" height="65" alt="" onError={() => setAvatarFailed(true)} />}
              </span>
            </div>

            <div className="bottom">
              <div className="social-buttons-container">
                {socialLinks.map(({ title, Icon, size, url }) => (
                  <a key={title} aria-label={title} href={url} target="_blank" rel="noopener noreferrer">
                    <i><Icon width={size} height={size} aria-hidden="true" /></i>
                    <span aria-hidden="true"><b>{title}</b></span>
                  </a>
                ))}
              </div>
              <div className="site-links">
                {siteLinks.map(({ title, icon, url }) => {
                  const Icon = siteIcons[icon]
                  return (
                    <a key={title} aria-label={title} href={url} target="_blank" rel="noopener noreferrer">
                      <i><Icon width={18} height={18} aria-hidden="true" /></i>
                      <span aria-hidden="true"><b>{title}</b></span>
                    </a>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  )
}

export default function App() {
  return (
    <>
      <div className="base_bg">
        <LetterGlitch
          glitchSpeed={100}
          centerVignette
          outerVignette
          smooth={true}
        />
      </div>
      <Profile />
    </>
  )
}
