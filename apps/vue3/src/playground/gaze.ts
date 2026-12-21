export function followPointer(face: SVGSVGElement, reduced: MediaQueryList, signal: AbortSignal) {
  const eyes = face.querySelector<SVGGElement>('.blink')!
  let pointer: PointerEvent | undefined
  let frame = 0
  let last = 0
  let rest: ReturnType<typeof setTimeout>
  let dirty = false
  let x = 0
  let y = 0
  let vx = 0
  let vy = 0
  let aimX = 0
  let aimY = 0

  function show() {
    eyes.style.setProperty('--gaze', `${x}px, ${y}px`)
  }

  function move(time: number) {
    frame = 0
    const dt = last
      ? Math.min(0.05, (time - last) / 1000)
      : 1 / 60
    last = time
    if (dirty) {
      dirty = false
      // 只在指针移动的帧读取一次矩阵，抵消云朵的倾角和缩放。
      const matrix = pointer && face.getScreenCTM()
      if (pointer && matrix && Math.abs(matrix.a * matrix.d - matrix.b * matrix.c) > 0.00001) {
        const local = matrix.inverse()
        const dx = local.a * pointer.clientX + local.c * pointer.clientY + local.e - 100
        const dy = local.b * pointer.clientX + local.d * pointer.clientY + local.f - 104
        const distance = Math.hypot(52, dx, dy)
        aimX = 6.6 * dx / distance
        aimY = 11.4 * dy / distance
      }
      else {
        aimX = aimY = 0
      }
    }

    // 临界阻尼保留折返速度，跟随快、回中慢，稳定后停止请求帧。
    const rate = pointer ? 34 : 21
    const decay = Math.exp(-rate * dt)
    const dx = x - aimX
    const dy = y - aimY
    const ux = vx + rate * dx
    const uy = vy + rate * dy
    x = aimX + (dx + ux * dt) * decay
    y = aimY + (dy + uy * dt) * decay
    vx = (vx - rate * ux * dt) * decay
    vy = (vy - rate * uy * dt) * decay
    if (Math.hypot(x - aimX, y - aimY) < 0.008 && Math.hypot(vx, vy) < 0.2) {
      x = aimX
      y = aimY
      vx = vy = last = 0
    }
    else {
      frame = requestAnimationFrame(move)
    }
    show()
  }

  function aim(event?: PointerEvent) {
    pointer = event
    dirty = true
    if (!frame)
      frame = requestAnimationFrame(move)
  }

  function reset() {
    clearTimeout(rest)
    if (pointer)
      aim()
  }

  function suspend() {
    // 恢复动效或返回前台时，指针可能先于状态通知到达，不能清掉新目标。
    if (!signal.aborted && !reduced.matches && !document.hidden)
      return
    clearTimeout(rest)
    cancelAnimationFrame(frame)
    pointer = undefined
    dirty = false
    frame = last = x = y = aimX = aimY = vx = vy = 0
    show()
  }

  window.addEventListener('pointermove', (event) => {
    if (reduced.matches || document.hidden || event.pointerType === 'touch')
      return
    aim(event)
    clearTimeout(rest)
    rest = setTimeout(reset, 2600)
  }, { passive: true, signal })
  window.addEventListener('pointercancel', reset, { signal })
  window.addEventListener('blur', reset, { signal })
  document.documentElement.addEventListener('pointerleave', reset, { signal })
  document.addEventListener('visibilitychange', suspend, { signal })
  reduced.addEventListener('change', suspend, { signal })
  signal.addEventListener('abort', suspend, { once: true })
}
