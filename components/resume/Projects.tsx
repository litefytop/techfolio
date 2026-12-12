import { PROJECTS } from '@/content/projects'

// 项目区（蓝图 01.2 区块 4）：卡片摘要 → details 展开；锚点与浮层「在标准版查看」互通。
// 顺序：Litefy → ops-web → LIS → PACS（基础库 → 应用叙事）。
export default function Projects() {
  return (
    <section className="block" id="projects">
      <div className="container">
        <h2>项目</h2>
        <p className="block-sub">四个项目 · 同一份数据源驱动标准版、3D 展厅浮层与热点标签</p>
        {PROJECTS.map((p) => (
          <article className="project" key={p.id} id={p.anchor} style={{ '--pc': p.themeColor } as React.CSSProperties}>
            <div className="project-head">
              <h3>{p.name}</h3>
              <span className="room-badge">3D 展厅 · {p.roomLabel}</span>
            </div>
            <p className="project-tagline">{p.tagline}</p>
            <div className="project-tags">
              {p.tags.map((t) => (
                <span className="kw" key={t}>
                  {t}
                </span>
              ))}
            </div>
            <p style={{ fontSize: 14, color: 'var(--ink-2)', margin: '0 0 12px' }}>{p.summary}</p>
            <details>
              <summary>展开详情</summary>
              <div className="project-detail">
                <ul>
                  {p.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                <div className="project-links">
                  {p.links.site && (
                    <a href={p.links.site} target="_blank" rel="noreferrer">
                      {p.links.site.replace(/^https?:\/\//, '')} ↗
                    </a>
                  )}
                  {p.links.github ? (
                    <a href={p.links.github} target="_blank" rel="noreferrer">
                      GitHub ↗
                    </a>
                  ) : (
                    <span className="todo">GitHub（占位待补）</span>
                  )}
                  {p.links.note && <span className="todo">{p.links.note}</span>}
                </div>
              </div>
            </details>
          </article>
        ))}
      </div>
    </section>
  )
}
