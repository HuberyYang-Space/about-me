import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const sites = {
  html: { name: 'Hubery HTML', color: '#FFAA6D' },
  react: { name: 'Hubery React', color: '#69C9FF' },
  vue3: { name: 'Hubery Vue', color: '#57D5AD' },
}

// 竖屏逻辑宽高与像素比。同样是 414 × 896 的设备也有两种像素比。
const screens = [
  [1024, 1366, 2],
  [834, 1194, 2],
  [768, 1024, 2],
  [820, 1180, 2],
  [834, 1112, 2],
  [810, 1080, 2],
  [744, 1133, 2],
  [440, 956, 3],
  [402, 874, 3],
  [420, 912, 3],
  [430, 932, 3],
  [393, 852, 3],
  [390, 844, 3],
  [428, 926, 3],
  [375, 812, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [375, 667, 2],
  [320, 568, 2],
]

export async function resources(site: string) {
  if (!Object.hasOwn(sites, site))
    throw new Error(`未知主页 ${site}`)
  const { name, color } = sites[site as keyof typeof sites]
  const files = new Map<string, Buffer>()
  function add(file: string) {
    const source = readFileSync(new URL(`../../packages/assets/brand/${site}/${file}`, import.meta.url))
    files.set(file, source)
    return source
  }
  const favicon = add('favicon.svg')
  add('apple-touch-icon.png')
  const icons = [192, 512].flatMap(size => ['any', 'maskable'].map((purpose) => {
    const prefix = purpose === 'any'
      ? 'icon'
      : 'maskable'
    const src = `${prefix}-${size}.png`
    add(src)
    return {
      src,
      purpose,
      sizes: `${size}x${size}`,
      type: 'image/png',
    }
  }))
  const manifest = {
    name,
    short_name: name,
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: color,
    background_color: color,
    icons,
  }
  files.set('manifest.webmanifest', Buffer.from(JSON.stringify(manifest)))

  // 只用透明稿生成启动图，桌面贴纸直接使用定稿原件。
  const marks = new Map<number, Buffer>()
  const startup = []
  for (const [w, h, ratio] of screens) {
    const size = 72 * ratio
    let input = marks.get(ratio)
    if (!input) {
      input = await sharp(favicon, { density: 72 * size / 64 }).resize(size).png().toBuffer()
      marks.set(ratio, input)
    }
    for (const direction of ['portrait', 'landscape']) {
      const [width, height] = direction === 'portrait'
        ? [w * ratio, h * ratio]
        : [h * ratio, w * ratio]
      const file = `startup-${width}x${height}.png`
      const image = await sharp({
        create: {
          width,
          height,
          channels: 3,
          background: color,
        },
      })
        .composite([
          { input, gravity: 'centre' },
        ])
        .png({ compressionLevel: 9 })
        .toBuffer()
      files.set(file, image)
      const media = `screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${direction})`
      startup.push({ file, media })
    }
  }

  // /assets/ 有一年缓存，连同清单和相对路径图标一起按内容换版。
  const hash = createHash('sha256')
  for (const [file, bytes] of files)
    hash.update(file).update(bytes)
  const base = `/assets/pwa-${site}-${hash.digest('hex').slice(0, 12)}/`
  const head = [
    `<link rel="icon" type="image/svg+xml" href="${base}favicon.svg">`,
    `<link rel="manifest" href="${base}manifest.webmanifest">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${base}apple-touch-icon.png">`,
    `<meta name="apple-mobile-web-app-title" content="${name}">`,
    '<meta name="mobile-web-app-capable" content="yes">',
    `<meta name="theme-color" content="${color}">`,
    ...startup.map(({ file, media }) => `<link rel="apple-touch-startup-image" media="${media}" href="${base}${file}">`),
  ].join('\n    ')
  return { files, base, head }
}
