export type Point = [number, number, number, number, string]

export function sampleIcon(svg: SVGSVGElement, chars: string, valid: () => boolean, show: (points: Point[]) => void) {
  const src = svg.cloneNode(true) as SVGSVGElement
  src.setAttribute('width', '120')
  src.setAttribute('height', '120')
  src.style.color = 'white'
  const im = new Image()
  im.onload = () => {
    if (!valid())
      return
    const sampled = document.createElement('canvas')
    sampled.width = sampled.height = 120
    const ctx = sampled.getContext('2d')
    if (!ctx)
      return
    ctx.drawImage(im, 0, 0)
    const pixels = ctx.getImageData(0, 0, 120, 120).data
    const points: Point[] = []
    for (let y = 2; y < 120; y += 4) {
      for (let x = 2; x < 120; x += 4) {
        if (pixels[4 * (120 * y + x) + 3] > 60) {
          points.push([
            x - 60,
            y - 60,
            Math.random() - 0.5,
            Math.random() - 0.5,
            chars[Math.floor(Math.random() * chars.length)],
          ])
        }
      }
    }
    show(points)
  }
  im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(src))}`
}
