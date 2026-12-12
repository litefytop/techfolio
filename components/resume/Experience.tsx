import { SITE } from '@/content/site'

// 工作经历 / 教育背景时间线（蓝图 01.2 区块 5 · 占位）
export default function Experience() {
  return (
    <section className="block" id="experience">
      <div className="container">
        <h2>经历</h2>
        <p className="block-sub">时间线占位 · 待真实资料后替换</p>
        <div className="timeline">
          {SITE.experience.map((e, i) => (
            <div className="tl-item" key={i}>
              <h4>
                {e.title}
                <span className="tl-period">{e.period}</span>
              </h4>
              <p>{e.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
