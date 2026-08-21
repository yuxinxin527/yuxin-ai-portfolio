# 发布到公共网站

本目录是纯静态网站，可以部署到 GitHub Pages、Netlify、Vercel 或 Cloudflare Pages。

## 最短方式

1. 将 `outputs` 文件夹内的全部文件上传到一个公开仓库的根目录。
2. 在仓库设置中开启 Pages / Static Site。
3. 发布目录选择仓库根目录，入口文件是 `index.html`。

## 重要说明

- 三个 AI Demo 会优先尝试免费公开模型；服务不可用时会自动回退到本地 Demo。
- 页面中的 PRD 是自拟作品集案例，已经明确标注，不应当表述为真实商业交付。
- `server.mjs` 只用于本地开发，不需要上传到静态托管平台。
