import { useLayoutEffect, useRef, useState } from 'react'
import Icon1 from '~/assets/icon1.svg?react'
import Icon2 from '~/assets/icon2.svg?react'
import Icon3 from '~/assets/icon3.svg?react'
import Icon4 from '~/assets/icon4.svg?react'
import Footer from '~/components/Footer'
import LetterGlitch from '~/components/LetterGlitch'
import Navigater from '~/components/Navigater/Navigater'
import avatar from './assets/avatar.webp'
import './App.css'

const socialLinks = [
  {
    title: 'github',
    Icon: Icon1,
    size: 20,
    url: 'https://github.com/Hub-yang',
  },
  {
    title: 'X',
    Icon: Icon2,
    size: 14,
    url: 'https://twitter.com/mochenghualei',
  },
  {
    title: 'bilibili',
    Icon: Icon3,
    size: 16,
    url: 'https://space.bilibili.com/278851804',
  },
  {
    title: 'youtube',
    Icon: Icon4,
    size: 18,
    url: 'https://www.youtube.com/@HuberyYang',
  },
]

const userInfo = {
  name: 'Hubery Yang',
  desc: '👋 Hi, 我是 "Hubery Yang"',
  post: '👨‍💻 前端开发者 | Vue & Nuxt & React & Python',
  hobby: '🚀 脚本编写, 网站开发',
  script: '💓 拍摄 | 剪辑 | 阅读 | 羽毛球',
  mail: '18830279823@163.com',
  phone: '17274892516',
}

const contacts = [
  { type: 'mail', label: '邮箱', icon: '📧' },
  { type: 'phone', label: '电话', icon: '📱' },
] as const

function Profile() {
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [notice, setNotice] = useState({ visible: false, failed: false })
  const copyRef = useRef<{ attempt: number, timer?: number }>({ attempt: 0 })
  const headerRef = useRef<HTMLElement>(null)
  const messageRef = useRef<HTMLDivElement>(null)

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
                  <a key={title} aria-label={title} title={title} href={url} target="_blank" rel="noopener noreferrer">
                    <Icon width={size} height={size} aria-hidden="true" />
                  </a>
                ))}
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
