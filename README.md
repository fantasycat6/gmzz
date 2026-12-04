# 🔮 诡秘之主 - 序列途径大全

基于《诡秘之主》设定整理的 22 条途径 / 220 个序列资料站。本仓库以 **Node.js 为主版本**，提供 **Cloudflare Pages + D1** 无服务器部署方案；原 Python（Flask）实现保留在 `gmzz-python` 分支。

**线上地址**：https://gmzz-8vp.pages.dev （默认管理员 `admin / admin`，部署后请及时改密）

## 功能

- 途径与序列浏览、序列详情展开、世界背景展示（卡片网格 + 按需展开 + 搜索）
- **5 套精美主题**：羊皮卷（默认 / 浅色）、秘典夜曲（暗色）、深渊墨绿、绯红之月、极光冰川；右下角 🎨 一键切换
  - 登录用户的主题偏好保存在数据库；游客通过 Cookie + localStorage 记忆
- 注册 / 登录 / 用户中心改密
- Markdown 下载与服务端导出
- 打印页与 PDF 导出（共用同一套美化打印版样式；页面入口仅保留「打印版」）
- 管理员后台：数据概览、途径与序列 CRUD、备份创建 / 列表 / 下载 / 恢复 / 上传、管理员改密
- 本地 SQLite（Node）与 Cloudflare D1（Pages）共用同一套前端与业务逻辑

## 仓库结构

| 路径 | 说明 |
| --- | --- |
| `node/` | Node 主服务与数据层（`server.js`、`db.js`、`auth.js`、`data.js`） |
| `functions/` | Cloudflare Pages Functions：API 与动态页面（目录名由 Cloudflare 约定，不能改） |
| `pages-shared/` | Pages 专用 ESM 模块（含构建期预编译的首页模板与初始化 SQL） |
| `templates/` | 页面模板源文件（Node 版由 EJS 渲染，Pages 版在构建期预编译） |
| `public/` | Pages 静态页面与 `favicon.ico`（`npm run build` 生成） |
| `public/assets/` | 共享前端资源：`theme.css`（5 套主题变量 + 通用组件）、`theme.js`（主题切换器） |
| `data/` | 内容源 `sequences.json`、本地 SQLite 数据库与备份 |
| `d1/` | D1 建表脚本与种子数据 |
| `scripts/` | 构建、模板同步、favicon 生成与启动脚本 |
| `exports/` | Node 版 Markdown 导出目录 |
| `docs/` | 架构、数据库、API、Cloudflare 部署文档 |

Python（Flask）历史版本：<https://github.com/fantasycat6/gmzz/tree/gmzz-python>

## 快速开始（Node 主版本）

需要 Node.js **22.5+**（使用内置 `node:sqlite`，无需编译原生模块）。

```bash
npm install
npm start
```

访问 <http://127.0.0.1:5000>。端口可用 `PORT=5001 npm start` 修改；Windows 也可运行 `scripts/start.bat`。

默认管理员：`admin` / `admin`。**启动后请立即修改密码**。

## 主题系统

所有页面共用一套主题变量（`public/assets/theme.css`），通过 `<html data-theme>` 切换：

| 主题 ID | 名称 | 风格 |
| --- | --- | --- |
| `parchment` | 羊皮卷 | 暖米色 · 古铜金（默认 / 浅色） |
| `mystic` | 秘典夜曲 | 深蓝紫 · 青金（暗色） |
| `abyss` | 深渊墨绿 | 墨绿色 · 翡翠 |
| `crimson` | 绯红之月 | 暗红色 · 玫瑰金 |
| `aurora` | 极光冰川 | 冷灰白 · 冰蓝（浅色） |

页面右下角的 🎨 按钮打开切换面板。游客的选择存于 Cookie + localStorage；登录后额外同步到 `users.theme` 字段，下次登录自动应用。主题接口见 [`docs/API.md`](docs/API.md)。

## Cloudflare Pages + D1

```bash
# 1. 创建 D1 数据库，把返回的 database_id 填入 wrangler.toml
npx wrangler d1 create gmzz

# 2. 构建静态资源并本地预览 Pages
npm run build
npm run cf:dev

# 3. 部署
npm run cf:deploy
```

Pages 版会在**首次请求**时自动建表并写入初始数据（`22 途径 / 220 序列`）；已存在的数据库不会被覆盖。若想手动全量重置，仍可执行 `d1/schema.sql` 与 `d1/seed.sql`（注意 `seed.sql` 会清空已有数据）。

完整步骤、环境变量与注意事项见 [`docs/DEPLOY-CLOUDFLARE.md`](docs/DEPLOY-CLOUDFLARE.md)。

## 常用命令

```bash
npm start          # 启动 Node 版
npm run dev        # Node 版热重载
npm run build      # 同步 Pages 静态页 / 共享模块 / D1 种子数据
npm run cf:dev     # 本地 Pages + D1 预览
npm run cf:deploy  # 部署到 Cloudflare Pages
```

修改 `templates/` 或 `data/sequences.json` 后，请先运行 `npm run build` 再部署 Pages 版。

## 文档

- [架构说明](docs/ARCHITECTURE.md)
- [数据库与数据迁移](docs/DATABASE.md)
- [API 接口](docs/API.md)
- [Cloudflare Pages + D1 部署](docs/DEPLOY-CLOUDFLARE.md)

## 说明

站点内容基于爱潜水的乌贼《诡秘之主》的设定整理，仅供个人学习与资料查阅。
