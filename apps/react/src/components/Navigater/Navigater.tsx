import { versions } from '@about-me/profile'
import './Navigater.css'

export default function Navigater() {
  return (
    <nav className="versions" aria-label="主页版本">
      <span>Build with</span>
      <span aria-current="page">
        React
        <span />
      </span>
      <a className="vue" href={versions.vue3}>to Vue</a>
      <a className="html" href={versions.html}>to Html</a>
    </nav>
  )
}
