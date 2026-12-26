import type { NextConfig } from 'next'

// 静态导出：产物在 out/，可直接托管 Cloudflare Pages 免费层（蓝图 04.2 已定）
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // Next 16 开发模式默认拦截非 localhost 来源的 dev 资源（HMR），会导致用
  // 127.0.0.1 / 局域网 IP 打开时整页脚本不激活（客户端组件不挂载、演示区空白）。
  allowedDevOrigins: ['127.0.0.1', '192.168.1.10'],
  // Tailwind CSS 4 只在站点主页的样式入口编译（app/site.css）；
  // /studio 的既有全局样式不经过该 loader，避免两套 token 互相覆盖。
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
}

export default nextConfig