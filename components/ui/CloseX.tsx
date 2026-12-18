// 关闭图标：内联 SVG 画 ✕（两条圆头线），不依赖系统字体的 U+2715 字形回退——
// 字符方案在 Windows 上会回退到 Segoe UI Symbol，受按钮 line-height/字体影响出现偏移、发虚（2026-12-16 用户反馈"变形"）。
// 颜色跟随 currentColor，尺寸随 font-size 场景由调用方传 size。
export default function CloseX({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path d="M2 2 L10 10 M10 2 L2 10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
