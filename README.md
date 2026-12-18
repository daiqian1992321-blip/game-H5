# Nightwave Live

**[打开直播大厅 · ดูไลฟ์เกมบน TikTok](https://daiqian1992321-blip.github.io/game-H5/)**

手机和电脑均可访问。默认泰文，右上角可切换中文。点击在播卡片前往主播的 TikTok 直播间。

网站只显示近期确认在播的频道。页面每 30 秒检查一次列表。超过 3 分钟没有新的在播证据时，卡片自动撤下。主播头像取自对应房间的公开资料，来源缺失时只显示姓名和账号。

## 开发

使用 Node.js 22 或更高版本。无需安装第三方依赖。

```sh
npm run build
npm test
npm run dev
```

预览端口为 4191。需要离线示例卡片时可运行 `node scripts/preview.mjs --fixture`，仅供本机验证。

## 发布与状态

GitHub Pages 从 main 分支的 docs 目录发布观众网页。Sites 提供动态房间接口及签名验证。前端和服务端分别发布，修改服务端时须同步更新 Sites。服务端只保存最新一份经过签名验证的在播列表。私钥留在 Mac 钥匙串，仓库只包含验签公钥。请勿提交采集库、登录凭据或运行日志。
