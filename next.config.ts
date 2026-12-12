import type { NextConfig } from 'next'

// 静态导出：产物在 out/，可直接托管 Cloudflare Pages 免费层（蓝图 04.2 已定）
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
}

export default nextConfig
