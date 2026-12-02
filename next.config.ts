import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  // 서버리스(Vercel)에서 PDF용 Chromium 실행 파일이 빠지지 않도록
  outputFileTracingIncludes: {
    "/api/render": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
