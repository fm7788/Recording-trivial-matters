# Recording-trivial-matters
Recording trivial matters
---
tsconfig.json / package.json
src/main.ts           画布逻辑（拖动、右键菜单、平移、持久化）
src/widgets/registry.ts   组件注册中心
src/widgets/calendar.ts   日历（农历）
src/widgets/lunar.ts      农历换算（1900-2100）
src/widgets/note.ts       便签纸（换色/提醒）
src/widgets/weather.ts    天气预报
src/widgets/fortune.ts    AI 运势
src/widgets/link.ts — 新增网站图标组件（favicon 自动抓取、右键编辑、大小调节）
src/widgets/weatherFx.ts — 天气特效层（雨/雪/夜晚）
public/               构建产物（可直接部署）
////////////////////////////////////////////////////////////////////////

一、Cloudflare Pages 部署
 
登录
dash.cloudflare.com
 → Workers & Pages → Create → Pages → Connect to Git

授权 GitHub，选中刚建的 Recording-trivial-matters 仓库

构建设置：

构建命令：    （空）
部署命令：    （空）
根目录：      /
构建输出目录： public

Framework preset: None

Build command：直接提交了 public/app.js 的话留空；只提交 src 的话填：

npx esbuild src/main.ts --bundle --format=esm --minify --outfile=public/app.js
Build output directory: public

点 Save and Deploy，约 30 秒后得到地址：https://<项目名>.pages.dev
