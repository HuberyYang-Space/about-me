import { versions } from '@about-me/profile'

export default function Navigater({ reboot }: { reboot: () => void }) {
  return (
    <nav className="versions switchboard" aria-label="主页版本">
      <button onClick={reboot} type="button" aria-label="React · 重播入场动画" aria-current="page">
        <svg viewBox="-12 -11 24 22" fill="none" stroke="currentColor" strokeWidth="1.15">
          <circle r="1.95" fill="currentColor" stroke="none" />
          <ellipse rx="11" ry="4.2" />
          <ellipse rx="11" ry="4.2" transform="rotate(60)" />
          <ellipse rx="11" ry="4.2" transform="rotate(120)" />
        </svg>
        React
      </button>
      <a href={versions.vue3}>Vue3</a>
      <a href={versions.html}>HTML</a>
    </nav>
  )
}
