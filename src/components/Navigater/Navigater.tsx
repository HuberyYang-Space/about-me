import './Navigater.css'

export default function Navigater() {
  return (
    <nav className="versions" aria-label="主页版本">
      <span>Build with</span>
      <span aria-current="page">
        React
        <span />
      </span>
      <a className="vue" href="https://vue3.huberyyang.site/">to Vue</a>
      <a className="html" href="https://html.huberyyang.site/">to Html</a>
    </nav>
  )
}
