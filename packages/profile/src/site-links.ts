export function alignHighlight(link: HTMLAnchorElement) {
  const row = link.parentElement!
  row.style.setProperty('--slot', String(Array.from(row.children).indexOf(link)))
}

// 两排各自移动下缘和气泡，链接本身的命中区域保持不动。
export function enableSiteLinks(onOpen?: (link: HTMLAnchorElement, switching: boolean) => void | (() => void)) {
  const controller = new AbortController()
  const { signal } = controller
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const slides = new WeakMap<HTMLElement, Animation[]>()
  let release: (() => void) | void
  let active: HTMLAnchorElement | undefined

  // 折返时从上一帧的实际位置和宽度接续，只移动当前气泡。退场时让横移自然结束。
  function slide(row: HTMLElement, link: HTMLAnchorElement, previous?: HTMLAnchorElement) {
    if (!previous || reduced.matches)
      return

    const from = previous.querySelector('span')!
    const to = link.querySelector('span')!
    // 窄屏末项为了避开视口边缘有额外偏移，用气泡实际中心接续。
    const center = (button: HTMLElement, tip: HTMLElement) => button.offsetLeft + tip.offsetLeft + tip.offsetWidth / 2
    const x = center(previous, from) - center(link, to) + (Number.parseFloat(getComputedStyle(from).translate) || 0)
    const scale = from.offsetWidth * (Number.parseFloat(getComputedStyle(from, '::after').scale) || 1) / to.offsetWidth
    slides.get(row)?.forEach(animation => animation.cancel())
    slides.set(row, [
      to.animate({
        translate: [`${x}px`, '0px'],
      }, { duration: 260, easing: 'cubic-bezier(0.18, 0.8, 0.24, 1)' }),
      to.animate({
        scale: [`${scale} 1`, '1 1'],
      }, { duration: 190, easing: 'ease-out', pseudoElement: '::after' }),
    ])
  }

  function position() {
    if (!active)
      return
    const row = active.parentElement!
    const box = active.getBoundingClientRect()
    if (row.classList.contains('site-links'))
      row.classList.toggle('above', box.bottom + 48 > window.innerHeight)
    else
      row.classList.toggle('below', box.top < 48)
  }
  window.addEventListener('scroll', position, { signal, passive: true })
  window.addEventListener('resize', position, { signal })

  function show(link?: HTMLAnchorElement, reveal = false) {
    if (active === link)
      return
    const row = link?.parentElement
    const switching = !!row && active?.parentElement === row
    if (link && row) {
      if (reveal)
        link.scrollIntoView({ block: 'nearest' })
      slide(row, link, switching ? active : undefined)
      link.classList.add('is-open')
    }
    active?.classList.remove('is-open')
    release?.()
    release = link && onOpen?.(link, switching)
    active = link
    position()
  }

  for (const row of document.querySelectorAll<HTMLElement>('.bottom > div')) {
    row.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && active?.parentElement === row)
        show()
    }, { signal })
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.bottom a')) {
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse')
        show(link)
    }, { signal })
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible'))
        show(link, true)
    }, { signal })
    link.addEventListener('blur', () => {
      if (active === link)
        show()
    }, { signal })
    // 仅站点需要触屏首次提示，社交链接仍然一次轻触直达。
    if (link.closest('.site-links')) {
      link.addEventListener('click', (event) => {
        const touch = event.pointerType === 'touch' || (!event.pointerType && event.detail > 0 && matchMedia('(hover: none)').matches)
        if (touch && active !== link) {
          event.preventDefault()
          show(link, true)
        }
      }, { signal })
    }
  }
  document.addEventListener('pointerdown', (event) => {
    if (active && !active.contains(event.target as Node))
      show()
  }, { signal })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape')
      show()
  }, { signal })
  return () => {
    release?.()
    controller.abort()
  }
}
