import type { Matrix } from './matrix'
import { alignHighlight, enableSiteLinks } from '@about-me/profile/site-links'
import { clamp } from './matrix'
import { forms } from './pixel-name'

export function bindMotion(host: HTMLElement, bg: Matrix, reduce: MediaQueryList) {
  const controller = new AbortController()
  const { signal } = controller
  const find = (selector: string) => host.querySelector<HTMLElement>(selector)!
  const panel = find('.panel')
  const glint = find('.glint')
  const status = find('.status')
  const face = find('.portrait')
  const sweep = find('.sweep')
  const letters = Array.from(host.querySelectorAll('h1 path'), el => ({
    el,
    original: el.getAttribute('d')!,
  }))
  let scanFrame = 0
  let tiltFrame = 0
  let playing = false
  let release = 0
  const links = find('.ports')
  const disposeLinks = enableSiteLinks((link) => {
    clearTimeout(release)
    alignHighlight(link)
    const row = link.parentElement!
    bg?.project(link.querySelector('svg'), link.offsetLeft + link.offsetWidth / 2 < row.clientWidth * 0.48
      ? -1
      : 1)
    return () => bg?.project(null)
  })
  links.addEventListener('click', () => bg?.wave(), { signal })

  function scramble(elapsed: number) {
    letters.forEach(({ el, original }, i) => {
      const t = elapsed - i * 6
      const active = t >= 0 && t < 164 + i * 15
      const d = active
        ? forms[(i * 7 + Math.floor(t / 42) * 3) % 10]
        : original
      if (el.getAttribute('d') === d)
        return
      el.setAttribute('d', d)
      if (active) {
        el.setAttribute('fill', i % 3
          ? 'var(--b)'
          : 'var(--lit)')
      }
      else {
        el.removeAttribute('fill')
      }
    })
  }
  const feedback: Animation[] = []
  function stopScan() {
    cancelAnimationFrame(scanFrame)
    feedback.splice(0).forEach(a => a.cancel())
    panel.classList.remove('reading')
    status.style.removeProperty('--progress')
    sweep.style.opacity = '0'
    scramble(-1)
  }
  face.addEventListener('click', () => {
    stopScan()
    if (reduce.matches)
      return
    const box = face.getBoundingClientRect()
    const crossing = 1030 * ((find('.identity').offsetTop + find('h1').offsetTop) / panel.clientHeight + 0.04) / 1.08
    const start = performance.now()
    bg?.excite(box.x + box.width / 2, box.y + box.height / 2)
    bg?.project(host.querySelector('nav svg'))
    clearTimeout(release)
    release = window.setTimeout(() => bg?.project(null), 1750)
    panel.classList.add('reading')
    function scan(now: number) {
      const elapsed = now - start
      const p = clamp(elapsed / 1030)
      sweep.style.opacity = String(Math.min(1, p * 8, (1 - p) * 8))
      sweep.style.setProperty('--scan', `${-54 + 108 * p}%`)
      status.style.setProperty('--progress', String(p))
      scramble(elapsed - crossing)
      if (p < 1)
        scanFrame = requestAnimationFrame(scan)
      else stopScan()
    }
    scanFrame = requestAnimationFrame(scan)
    feedback.push(find('.photo').animate({
      scale: [1, 0.94, 1],
      filter: ['brightness(1)', 'brightness(1.7)', 'brightness(1)'],
    }, { duration: 890, easing: 'cubic-bezier(.23,.65,.28,1)' }))
    host.querySelectorAll('.jump').forEach((el, i) => feedback.push(el.animate({
      translate: ['0 0', '0 -5px', '0 0'],
    }, { duration: 330, delay: 18 * i, easing: 'ease-out' })))
  }, { signal })

  let bounds: DOMRect | undefined
  function invalidate() {
    bounds = undefined
  }
  function resetTilt() {
    invalidate()
    cancelAnimationFrame(tiltFrame)
    panel.classList.remove('tracking')
    bg?.focus(0)
  }
  panel.addEventListener('pointermove', (e) => {
    if (playing || e.pointerType === 'touch' || reduce.matches || innerWidth < 520 || panel.inert)
      return
    cancelAnimationFrame(tiltFrame)
    tiltFrame = requestAnimationFrame(() => {
      const box = bounds ??= panel.parentElement!.getBoundingClientRect()
      const x = clamp((e.clientX - box.left) / box.width)
      const y = clamp((e.clientY - box.top) / box.height)
      panel.classList.add('tracking')
      glint.style.setProperty('--u', `${x * 100}%`)
      glint.style.setProperty('--v', `${y * 100}%`)
      panel.style.setProperty('--rx', `${(0.5 - y) * 11}deg`)
      panel.style.setProperty('--ry', `${(x - 0.5) * 11}deg`)
    })
  }, { signal })
  panel.addEventListener('pointerenter', () => bg?.focus(1), { signal })
  panel.addEventListener('pointerleave', resetTilt, { signal })
  window.addEventListener('blur', resetTilt, { signal })
  window.addEventListener('resize', resetTilt, { signal })
  window.addEventListener('scroll', invalidate, { passive: true, signal })
  function reset() {
    clearTimeout(release)
    bg?.project(null)
    resetTilt()
    stopScan()
  }
  reduce.addEventListener('change', reset, { signal })
  document.addEventListener('visibilitychange', reset, { signal })
  let bootFrame = 0
  const entrance: Animation[] = []
  const ease = 'cubic-bezier(.16,.74,.18,1)'
  function stage(el: Element, frames: Keyframe[], delay: number, duration: number, easing = ease) {
    // 透明控件不能接住用于跳过开场的点击，显示后保留原生操作。
    if (frames[0].opacity === 0 && (el.matches('a') || el.querySelector('a, button, input'))) {
      frames[0].pointerEvents = 'none'
      frames.splice(1, 0, { pointerEvents: 'auto', offset: 0.06 })
    }
    const run = el.animate(frames, {
      delay,
      duration,
      easing,
      fill: 'both',
    })
    entrance.push(run)
  }
  function finishBoot() {
    if (!playing)
      return
    playing = false
    cancelAnimationFrame(bootFrame)
    for (const motion of entrance)
      motion.cancel()
    entrance.length = 0
    host.classList.remove('igniting')
    scramble(-1)
    bg?.launch(-10000)
  }
  function startBoot() {
    finishBoot()
    reset()
    if (reduce.matches)
      return
    host.classList.add('igniting')
    const start = performance.now()
    bg?.launch(start)
    playing = true
    const openEase = 'cubic-bezier(.65,0,.18,1)'
    stage(panel, [
      { clipPath: 'inset(50% 0 50% 0 round 7px)' },
      { clipPath: 'inset(0% 0 0% 0 round 7px)' },
    ], 208, 485, openEase)
    host.querySelectorAll('.ignition i').forEach((line, i) => {
      const y = i === 0
        ? -263
        : 263
      stage(line, [
        { transform: 'translateY(0) scaleX(.012)', opacity: 0 },
        {
          transform: 'translateY(0) scaleX(.06)',
          opacity: 0.96,
          offset: 45 / 820,
          easing: 'cubic-bezier(.38,0,.08,1)',
        },
        {
          transform: 'translateY(0) scaleX(1)',
          opacity: 0.92,
          offset: 208 / 820,
          easing: openEase,
        },
        { transform: `translateY(${y}px) scaleX(1)`, opacity: 0.55, offset: 693 / 820 },
        { transform: `translateY(${y}px) scaleX(.92)`, opacity: 0 },
      ], 0, 820, 'linear')
    })
    const rise = (node: Element, at: number, dy = 9, ms = 310) => stage(node, [
      { opacity: 0, transform: `translateY(${dy}px)` },
      { opacity: 1, transform: 'translateY(0px)' },
    ], at, ms)
    stage(find('.brackets'), [
      { opacity: 0, transform: 'scale(1.11)' },
      { opacity: 1, transform: 'scale(1)' },
    ], 435, 355)
    rise(find('.strip'), 490, -8)
    stage(face, [
      { clipPath: 'inset(0 0 100% 0)', opacity: 0.15 },
      { clipPath: 'inset(0 0 0% 0)', opacity: 1 },
    ], 510, 345)
    stage(find('.prompt'), [
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)' },
    ], 518, 310, 'steps(15)')
    stage(find('h1'), [
      { opacity: 0, clipPath: 'inset(-10px 100% -10px -10px)' },
      { opacity: 1, clipPath: 'inset(-10px -10px -10px -10px)' },
    ], 605, 298)
    rise(find('.occupation'), 775, 5)
    host.querySelectorAll('.record').forEach((el, i) => {
      const at = 786 + i * 67
      rise(el, at, 7, 290)
      stage(el, [
        { clipPath: 'inset(0 100% 0 0)' },
        { clipPath: 'inset(0 0% 0 0)' },
      ], at, 310)
    })
    stage(find('.ports'), [
      { opacity: 0 },
      { opacity: 1 },
    ], 1000, 270)
    host.querySelectorAll('.jump').forEach((el, i) => {
      stage(el, [
        { opacity: 0, transform: 'translateY(9px) scale(.78)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], 1030 + i * 28, 305, 'cubic-bezier(.2,.75,.26,1.13)')
    })
    rise(find('.command'), 1270, 5, 340)
    rise(status, 1190, 12, 395)
    rise(find('nav'), 615, -8, 450)
    rise(find('.legal'), 1120, 5, 430)
    const update = (now: number) => {
      const ms = now - start
      scramble((ms - 566) * 0.62)
      if (ms < 1690)
        bootFrame = requestAnimationFrame(update)
      else finishBoot()
    }
    bootFrame = requestAnimationFrame(update)
  }

  host.addEventListener('pointerdown', finishBoot, { capture: true, signal })
  host.addEventListener('focusin', finishBoot, { signal })
  document.addEventListener('keydown', (e) => {
    if (!e.isComposing && !e.repeat)
      finishBoot()
  }, { capture: true, signal })
  reduce.addEventListener('change', finishBoot, { signal })
  document.addEventListener('visibilitychange', finishBoot, { signal })
  if (!document.hidden)
    startBoot()
  return {
    startBoot,
    reset,
    dispose() {
      finishBoot()
      reset()
      disposeLinks()
      controller.abort()
    },
  }
}
