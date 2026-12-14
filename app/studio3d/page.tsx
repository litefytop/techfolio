'use client'

import { useEffect } from 'react'

// /studio3d 已并入沙盘实现（双点医院式 3D 自由视角沙盘）：这里只做旧链接的平滑重定向，
// 不再维护第二套 3D 展厅（两套实现互相拖后腿，蓝图里已定“只保留一套”）。
export default function Studio3DPage() {
  useEffect(() => {
    window.location.replace('/studio/')
  }, [])

  return (
    <div className="studio-root">
      <div className="studio-boot">
        <div className="spin" />
        <p>3D 展厅已升级为自由视角沙盘，正在跳转…</p>
        <p>
          没有自动跳转？<a href="/studio/" style={{ color: '#8b7cff', fontWeight: 600 }}>手动进入沙盘 →</a>
          {' · '}
          <a href="/" style={{ color: '#8b7cff', fontWeight: 600 }}>回到技术集主页</a>
        </p>
      </div>
    </div>
  )
}
