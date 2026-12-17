// 两排各自移动下缘和气泡，链接本身的命中区域保持不动。
export function enableSiteLinks() {
  const controller = new AbortController()
  const { signal } = controller
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const slides = new WeakMap<HTMLElement, Animation[]>()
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

  function show(link?: HTMLAnchorElement, reveal = false) {
    if (active === link)
      return
    const row = link?.parentElement
    if (link && row) {
      if (reveal)
        link.scrollIntoView({ block: 'nearest' })
      const box = link.getBoundingClientRect()
      const switching = active?.parentElement === row
      slide(row, link, switching ? active : undefined)
      // 给气泡留出 48px，触屏与键盘滚动再预留卡片透视引起的偏差。
      if (row.classList.contains('site-links'))
        row.classList.toggle('above', box.bottom + 48 > window.innerHeight)
      else
        row.classList.toggle('below', box.top < 48)
      row.classList.toggle('is-switching', switching)
      row.style.setProperty('--slot', String(Array.from(row.children).indexOf(link)))
      link.classList.add('is-open')
    }
    active?.classList.remove('is-open')
    active?.style.removeProperty('--x')
    active?.style.removeProperty('--y')
    active = link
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
    link.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || active !== link || event.target !== link)
        return
      const x = event.offsetX / link.offsetWidth - 0.5
      const y = event.offsetY / link.offsetHeight - 0.5
      link.style.setProperty('--x', String(x))
      link.style.setProperty('--y', String(y))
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
  return () => controller.abort()
}
