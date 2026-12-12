import StudioCTA from './StudioCTA'

// 顶部导航（蓝图 01.2 区块 0）：吸顶 + 锚点平滑滚动 + 3D 展厅按钮
export default function Nav() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <a className="nav-logo" href="#top">
          Code<em>Corridor</em>
        </a>
        <div className="nav-menu">
          <a href="#projects">项目</a>
          <a href="#skills">技能</a>
          <a href="#experience">经历</a>
          <a href="#contact">联系</a>
        </div>
        <div className="nav-cta">
          <StudioCTA small />
        </div>
      </div>
    </nav>
  )
}
