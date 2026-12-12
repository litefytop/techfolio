import { SITE } from '@/content/site'

// 联系方式（蓝图 01.2 区块 6 · 占位）
export default function Contact() {
  return (
    <section className="block" id="contact">
      <div className="container">
        <h2>联系我</h2>
        <p className="block-sub">联系方式占位 · 待真实资料后替换</p>
        <div className="contact-list">
          <div className="contact-item">
            <b>邮箱</b>
            <a href={`mailto:${SITE.contact.email}`}>{SITE.contact.email}（占位）</a>
          </div>
          <div className="contact-item">
            <b>GitHub</b>
            <a href={SITE.contact.github} target="_blank" rel="noreferrer">
              {SITE.contact.github.replace(/^https?:\/\//, '')}（占位）
            </a>
          </div>
          <div className="contact-item">
            <b>组件库文档站</b>
            <a href={SITE.contact.litefy} target="_blank" rel="noreferrer">
              litefy.top
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

// Footer（蓝图 01.2 区块 7）
export function Footer() {
  return (
    <footer>
      <div className="container">
        © 2026 CodeCorridor · <span className="todo">备案信息占位</span>
        <br />
        本站 3D 展厅基于 Three.js / React Three Fiber 构建 ·
        <a href="/studio/" style={{ color: 'var(--accent)', fontWeight: 600, marginLeft: 6 }}>
          进入 3D 展厅 →
        </a>
      </div>
    </footer>
  )
}
