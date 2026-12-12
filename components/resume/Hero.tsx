import { SITE } from '@/content/site'
import StudioCTA from './StudioCTA'

// Hero（蓝图 01.3 文案 · 姓名等占位符待真实资料替换）
export default function Hero() {
  return (
    <header className="hero" id="top">
      <div className="container">
        <h1>{SITE.owner}</h1>
        <div className="hero-role">
          {SITE.role} · {SITE.headline}
        </div>
        <p className="hero-intro">{SITE.intro}</p>
        <div className="hero-actions">
          <a className="btn btn-ghost" href="#projects">
            查看项目
          </a>
          <StudioCTA />
        </div>
        <div className="hero-kw">
          <span className="cta-note">3D 自由视角沙盘（双点医院式），点房间看项目；移动端请用标准简历</span>
        </div>
        <div className="hero-kw">
          {SITE.keywords.map((k) => (
            <span className="kw" key={k}>
              {k}
            </span>
          ))}
        </div>
      </div>
    </header>
  )
}
