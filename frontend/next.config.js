/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  // API 代理：将前端 /api/* 请求转发到后端
  // API_PROXY_TARGET 是服务器端环境变量（不含 NEXT_PUBLIC_ 前缀）
  // - 本地开发默认值: http://localhost:3000
  // - Docker 中设为: http://lovebird-backend:3000
  async rewrites() {
    const target = process.env.API_PROXY_TARGET || 'http://localhost:3000';
    return [
      {
        source: '/api/:path*',
        destination: `${target}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
