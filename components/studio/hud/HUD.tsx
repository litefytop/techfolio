'use client'

import { type StationId } from '@/content/stations'
import MiniMap from './MiniMap'

interface Props {
  current: StationId
  visited: StationId[]
  onNavigate: (id: StationId) => void
  slow: boolean
  showTip: boolean
  onCloseTip: () => void
  /** 导航形态：map = 右下角小地图（3D）；none = 不挂任何导航 UI（2.5D，位置直接写在地面） */
  navMode?: 'map' | 'none'
  /** 版式切换器：当前页面（cur 高亮） */
  mode?: 'resume' | 'iso' | '3d'
  /** 移动端：隐藏 沙盘 / 3D 入口（这两个版式不支持移动端） */
  hideSceneLinks?: boolean
}

// HUD：右上「版式切换器」（技术集 / 沙盘 两段选择，当前项高亮）+ 左下首次提示；
// 2.5D/3D 都不在顶部挂站位名 chip。
// 2.5D navMode='none'：无底部导航条，区域名/动线由场景地面标识与热点承担；
// 3D navMode='map'：右下角小地图（整间房/走廊可点），返回上一站位的入口在画面底部。
export default function HUD({
  current,
  visited,
  onNavigate,
  slow,
  showTip,
  onCloseTip,
  navMode = 'none',
  mode = 'iso',
  hideSceneLinks = false,
}: Props) {
  return (
    <>
      <div className="hud-top">
        <div className="hud-title">
          Code<em>Corridor</em> · Studio
        </div>
        <nav className="hud-switch" aria-label="版式切换">
          {/* 用原生 <a> 而不是 Link：整页回到主页，才能卸掉展厅的 globals.css，避免旧通用类名压住主页的 Litefy 工具类。 */}
          <a href="/" className={mode === 'resume' ? 'cur' : ''} aria-current={mode === 'resume' ? 'page' : undefined}>
            技术集
          </a>
          {!hideSceneLinks && (
            <a href="/studio/" className={mode === 'iso' ? 'cur' : ''} aria-current={mode === 'iso' ? 'page' : undefined}>
              沙盘
            </a>
          )}
        </nav>
      </div>

      {slow && (
        <div className="hud-banner">检测到网络较慢或设备内存有限，体验可能卡顿 · 完整索引在技术集主页，随时可返回</div>
      )}

      {navMode === 'map' && <MiniMap current={current} visited={visited} onNavigate={onNavigate} />}

      {/* 沙盘 → 3D 的入口已移除：右上角 segment（沙盘 / 3D）已经是唯一切换入口 */}


      {showTip && (
        <div className="hud-tip">
          {navMode === 'map'
            ? '点击房间里的电脑或走廊报刊架，镜头会飞过去并播放项目；右下角地图可以飞到任意房间。'
            : '镜头自动跟随导览员：左键点地面任意处，他就会走到那里；中键拖动转视角、滚轮缩放；挡住视线的墙会自动变透明。'}
          <br />
          <button onClick={onCloseTip}>知道了，不再显示</button>
        </div>
      )}
    </>
  )
}
