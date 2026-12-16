// 保留原生链接。触屏首次点击只展示站名，再点图标或气泡才跳转。
export function enableSiteLinks() {
  const controller = new AbortController()
  const { signal } = controller
  let active: HTMLAnchorElement | undefined

  function show(link?: HTMLAnchorElement, reveal = false) {
    active?.classList.remove('is-open')
    active = link
    link?.classList.add('is-open')
    if (reveal && link)
      link.scrollIntoView({ block: 'nearest' })
  }

  for (const link of document.querySelectorAll<HTMLAnchorElement>('.site-links a')) {
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse')
        show(link)
    }, { signal })
    link.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && active === link)
        show()
    }, { signal })
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible'))
        show(link, true)
    }, { signal })
    link.addEventListener('blur', () => {
      if (active === link)
        show()
    }, { signal })
    link.addEventListener('click', (event) => {
      const touch = event.pointerType === 'touch' || (!event.pointerType && event.detail > 0 && matchMedia('(hover: none)').matches)
      if (touch && active !== link) {
        event.preventDefault()
        show(link, true)
      }
    }, { signal })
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
