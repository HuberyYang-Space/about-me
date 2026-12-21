export function createFeedback(header: HTMLElement, feedback: HTMLElement) {
  const message = feedback.querySelector('span')!
  let attempt = 0
  let timer: number | undefined

  function position() {
    const nav = header.getBoundingClientRect()
    const left = feedback.getBoundingClientRect().left
    feedback.style.setProperty('--nav-bottom', `${nav.right > left
      ? nav.bottom
      : 0}px`)
  }
  const observer = new ResizeObserver(position)
  observer.observe(header)
  observer.observe(feedback)
  observer.observe(document.documentElement)
  window.addEventListener('scroll', position, { passive: true })

  function hide() {
    feedback.classList.remove('is-visible')
  }
  function clear() {
    attempt++
    clearTimeout(timer)
    hide()
  }
  function show(text: string, result: 'success' | 'error' | 'info' = 'info') {
    attempt++
    clearTimeout(timer)
    message.textContent = text
    feedback.dataset.result = result
    position()
    feedback.classList.add('is-visible')
    timer = window.setTimeout(hide, 2000)
  }
  async function copy(value: string) {
    const current = ++attempt
    let failed = false
    try {
      await navigator.clipboard.writeText(value)
    }
    catch {
      failed = true
    }
    // 权限弹窗可能晚于下一次操作或组件卸载返回。
    if (current === attempt)
      show(failed ? '复制失败，请手动选择' : '拷贝成功', failed ? 'error' : 'success')
  }
  function dispose() {
    clear()
    observer.disconnect()
    window.removeEventListener('scroll', position)
  }
  return { copy, show, clear, dispose }
}
