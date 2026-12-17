// 两排各自移动下缘和气泡，链接本身的命中区域保持不动。
export function enableSiteLinks() {
  const controller = new AbortController()
  const { signal } = controller
  let active: HTMLAnchorElement | undefined

  function show(link?: HTMLAnchorElement, reveal = false) {
    if (active === link)
      return
    const row = link?.parentElement
    active?.classList.remove('is-open')
    active?.style.removeProperty('--x')
    active?.style.removeProperty('--y')
    if (link && row) {
      if (reveal)
        link.scrollIntoView({ block: 'nearest' })
      const box = link.getBoundingClientRect()
      const labelWidth = link.querySelector('b')!.offsetWidth
      // 给气泡留出 48px，触屏与键盘滚动再预留卡片透视引起的偏差。
      if (row.classList.contains('site-links'))
        row.classList.toggle('above', box.bottom + 48 > window.innerHeight)
      else
        row.classList.toggle('below', box.top < 48)
      row.classList.toggle('is-switching', active?.parentElement === row)
      row.style.setProperty('--label-width', `${labelWidth}px`)
      row.style.setProperty('--slot', link.style.getPropertyValue('--index'))
      link.classList.add('is-open')
    }
    active = link
  }

  for (const row of document.querySelectorAll<HTMLElement>('.bottom > div')) {
    row.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && active?.parentElement === row)
        show()
    }, { signal })
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.bottom a')) {
    link.style.setProperty('--index', String(Array.from(link.parentElement!.children).indexOf(link)))
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse')
        show(link)
    }, { signal })
    link.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || active !== link || event.target !== link)
        return
      link.style.setProperty('--x', String(event.offsetX / link.offsetWidth - 0.5))
      link.style.setProperty('--y', String(event.offsetY / link.offsetHeight - 0.5))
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
