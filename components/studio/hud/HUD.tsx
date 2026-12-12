'use client'

import Link from 'next/link'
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

// HUD：右上「版式切换器」（简历 / 沙盘 / 3D 三段选择，当前项高亮）+ 左下首次提示；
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
          <Link href="/" className={mode === 'resume' ? 'cur' : ''} aria-current={mode === 'resume' ? 'page' : undefined}>
            简历
          </Link>
          {!hideSceneLinks && (
            <Link href="/studio/" className={mode === 'iso' ? 'cur' : ''} aria-current={mode === 'iso' ? 'page' : undefined}>
              沙盘
            </Link>
          )}
        </nav>
      </div>

      {slow && (
        <div className="hud-banner">检测到网络较慢或设备内存有限，体验可能卡顿 · 完整内容在标准版，随时可返回</div>
      )}

      {navMode === 'map' && <MiniMap current={current} visited={visited} onNavigate={onNavigate} />}

      {/* 沙盘 → 3D 的入口已移除：右上角 segment（沙盘 / 3D）已经是唯一切换入口 */}


      {showTip && (
        <div className="hud-tip">
          {navMode === 'map'
            ? '点击房间里的电脑或走廊电视，镜头会飞过去并播放项目；右下角地图可以飞到任意房间。'
            : '双点医院式沙盘：中键拖动转视角、左键或右键拖动平移、滚轮缩放；挡住视线的墙会自动变透明；点击房间飞过去，点击电脑屏幕播放项目。'}
          <br />
          <button onClick={onCloseTip}>知道了，不再显示</button>
        </div>
      )}
    </>
  )
}
