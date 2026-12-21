import type { Matrix } from './effects/matrix'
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
import { contacts, socialLinks as links, profile, siteLinks, userInfo } from '@about-me/profile'
import { createFeedback } from '@about-me/profile/clipboard'
import { Fragment, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import Footer from '~/components/Footer'
import Navigater from '~/components/Navigater/Navigater'
import StatusBar from './components/StatusBar'
import Terminal from './components/Terminal'
import { createMatrix } from './effects/matrix'
import { bindMotion } from './effects/motion'
import { pixelName } from './effects/pixel-name'
import './App.css'

const letters = pixelName(userInfo.name)
const records = [
  ['stack', profile.stack],
  ['work', profile.skills],
  ['life', profile.interests],
] as const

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

export default function App() {
  const [shell, setShell] = useState(false)
  const [mini, setMini] = useState(false)
  const motionRef = useRef<ReturnType<typeof bindMotion> | null>(null)
  const bgRef = useRef<Matrix>(undefined)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const bg = createMatrix(canvasRef.current!, reduce)
    const motion = bindMotion(canvasRef.current!.parentElement!, bg, reduce)
    motionRef.current = motion
    bgRef.current = bg
    return () => {
      motion.dispose()
      bg?.dispose()
    }
  }, [])

  const [avatarFailed, setAvatarFailed] = useState(false)
  const noticeRef = useRef<ReturnType<typeof createFeedback> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const minRef = useRef<HTMLButtonElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const messageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const feedback = createFeedback(headerRef.current!.querySelector('nav')!, messageRef.current!)
    noticeRef.current = feedback
    return feedback.dispose
  }, [])

  function copy(type: 'mail' | 'phone') {
    bgRef.current?.wave()
    void noticeRef.current?.copy(userInfo[type])
  }

  function change(on: boolean) {
    motionRef.current?.reset()
    setShell(on)
  }
  function home() {
    change(false)
    inputRef.current!.value = ''
    bgRef.current?.wave()
  }
  function reboot() {
    home()
    inputRef.current!.blur()
    noticeRef.current?.clear()
    motionRef.current?.startBoot()
  }
  function minimize(on: boolean) {
    motionRef.current?.reset()
    bgRef.current?.matrix(on)
    setMini(on)
    noticeRef.current?.clear()
  }
  const restoreRef = useRef<HTMLButtonElement>(null)
  const wasMiniRef = useRef(false)
  useLayoutEffect(() => {
    if (mini)
      restoreRef.current?.focus({ preventScroll: true })
    else if (wasMiniRef.current)
      (shell ? inputRef : minRef).current?.focus({ preventScroll: true })
    wasMiniRef.current = mini
  }, [mini, shell])
  const escape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.isComposing || e.repeat)
      return
    if (mini)
      minimize(false)
    else if (shell)
      home()
    else if (e.target instanceof HTMLInputElement)
      e.target.blur()
  })
  useLayoutEffect(() => {
    const handle = (e: KeyboardEvent) => escape(e)
    document.addEventListener('keydown', handle)
    return () => document.removeEventListener('keydown', handle)
  }, [])
  return (
    <main className={mini ? 'signal matrix' : 'signal'}>
      <canvas className="ether" ref={canvasRef} aria-hidden="true" />
      <header ref={headerRef} className="page-header"><Navigater reboot={reboot} /></header>
      <div className="copy-feedback" ref={messageRef} role="status">
        <span />
      </div>
      <div className="content">
        <div className="info_card anchor">
          <div className="ignition" aria-hidden="true">
            <i />
            <i />
          </div>
          <article className={shell ? 'card panel shell-open' : 'card panel'} inert={mini} aria-label={`${userInfo.name} 个人名片`}>
            <div className="glint" aria-hidden="true" />
            <div className="brackets" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <header className="strip">
              <button type="button" className="home" aria-label="hubery@react 返回主卡" disabled={!shell} onClick={home}>
                <svg aria-hidden="true" width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="2">
                  <path className="chevron" d="m1 3 5 5-5 5m7 0h8" />
                  <path className="back" d="m6 3-5 5 5 5M1 8h11q4 0 4-4V2" />
                </svg>
                hubery
                <span>@</span>
                <strong>react</strong>
                <span>:</span>
                <em>~</em>
              </button>
              <div className="window" role="group" aria-label="窗口操作">
                <button type="button" ref={minRef} className="min" onClick={() => minimize(true)} aria-label="最小化并显示字符骷髅"><svg viewBox="0 0 18 18"><path d="M2.5 11h13" /></svg></button>
              </div>
            </header>
            <div className="identity">
              <button
                type="button"
                onClick={() => {
                  if (matchMedia('(prefers-reduced-motion: reduce)').matches)
                    noticeRef.current?.show(`${userInfo.name}  ·  React`)
                }}
                className="portrait"
                aria-label="扫描整张名片"
              >
                <span className="photo">
                  {avatarFailed
                    ? 'HY'
                    : <img className="avatar" src={avatar} width="90" height="90" alt="" onError={() => setAvatarFailed(true)} />}
                </span>
                <span className="focusmark" aria-hidden="true" />
              </button>
              <div className="nameblock">
                <div className="prompt">
                  <b>$</b>
                  {' '}
                  whoami
                </div>
                <h1 className="title">
                  {letters
                    ? (
                        <>
                          <span>{userInfo.name}</span>
                          <svg aria-hidden="true" viewBox={`0 0 ${letters.width} 8`}>
                            {letters.paths.map(({ d, x }) => <path key={x} d={d} transform={`translate(${x})`} />)}
                          </svg>
                        </>
                      )
                    : userInfo.name}
                </h1>
                <div className="occupation">
                  <span>&#47;&#47;</span>
                  {' '}
                  {profile.role}
                </div>
              </div>
            </div>
            <div className="bio" id="intro">
              {records.map(([key, list]) => (
                <div className="record" key={key}>
                  <b>{key}</b>
                  <span>
                    {list.map((v, i) => (
                      <Fragment key={v}>
                        {i > 0 && (
                          <i>
                            {key === 'stack'
                              ? ' / '
                              : ' · '}
                          </i>
                        )}
                        {v}
                      </Fragment>
                    ))}
                  </span>
                </div>
              ))}
              <div className="connect contact">
                {contacts.map(({ type, label }) => (
                  <label key={type} className="record">
                    <b>
                      {type === 'phone'
                        ? 'tel'
                        : type}
                    </b>
                    <span className="mail" id={type}>{userInfo[type]}</span>
                    <button type="button" aria-label={`复制${label}`} aria-describedby={type} onClick={() => copy(type)}>
                      <svg aria-hidden="true" viewBox="0 0 24 24">
                        <rect x="8" y="8" width="12" height="13" rx="2" />
                        <path d="M15 5V3H3v12h2" />
                      </svg>
                    </button>
                  </label>
                ))}
              </div>
            </div>
            <div className="bottom ports">
              <div className="jackrow social-buttons-container">
                {socialLinks.map(({ title, Icon, size, url }) => (
                  <a className="jump" key={title} aria-label={title} href={url} target="_blank" rel="noopener noreferrer">
                    <i><Icon width={size} height={size} aria-hidden="true" /></i>
                    <span aria-hidden="true"><b>{title}</b></span>
                  </a>
                ))}
              </div>
              <div className="jackrow sites site-links">
                {siteLinks.map(({ title, icon, url }) => {
                  const Icon = siteIcons[icon]
                  return (
                    <a className="jump" key={title} aria-label={title} href={url} target="_blank" rel="noopener noreferrer">
                      <i><Icon width={18} height={18} aria-hidden="true" /></i>
                      <span aria-hidden="true"><b>{title}</b></span>
                    </a>
                  )
                })}
              </div>
            </div>
            <Terminal
              inputRef={inputRef}
              reboot={reboot}
              open={shell}
              change={change}
              minimize={() => minimize(true)}
              boost={(fast) => {
                bgRef.current?.boost(fast)
                bgRef.current?.wave()
              }}
            />
            <StatusBar shell={shell} paused={mini} />
            <div className="sweep" />
          </article>
        </div>
      </div>
      <button
        type="button"
        ref={restoreRef}
        className="restore"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.repeat)
            e.preventDefault()
        }}
        hidden={!mini}
        onClick={() => minimize(false)}
      >
        [ Esc ] Return
      </button>
      <Footer />
    </main>
  )
}
