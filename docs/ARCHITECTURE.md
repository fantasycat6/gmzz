# 架构说明

仓库同时维护两套运行形态，业务数据与页面结构保持一致；Python（Flask）历史实现另存于 `gmzz-python` 分支。

```text
                    ┌──────────────────────┐
                    │  templates/ + data/  │
                    └──────────┬───────────┘
                               │ npm run build
              ┌────────────────┴────────────────┐
              ▼                                 ▼
   ┌────────────────────┐          ┌────────────────────────┐
   │ Node（默认主版本）  │          │ Pages + D1（无服务器）  │
   │ node/server.js     │          │ functions/             │
   │ Express            │          │ pages-shared/ (ESM)    │
   │ node:sqlite        │          │ D1 数据库              │
   │ data/gmzz.db       │          │ 首次请求自动初始化      │
   └────────────────────┘          └────────────────────────┘
```

## Node 主版本

- `node/server.js`：注册全部页面与 `/api/*` 路由。
- `node/db.js`：使用 Node 22 内置 `node:sqlite` 访问本地 `data/gmzz.db`；首次启动自动从 `data/sequences.json` 导入。
- `node/auth.js`：签名 Cookie 会话；Node 端密码哈希兼容 Werkzeug 的 `pbkdf2:sha256:600000$salt$hex`，因此旧账号可直接登录。`pages-shared/auth.mjs` 用于 Pages/D1 端，受 Workers 限制使用 100000 次迭代。
- `node/data.js`：Markdown、打印页与简洁打印版 HTML 生成；PDF 导出复用美化打印版（`renderPrintPage`）以保证与 `/print` 样式一致。
- `scripts/start.bat`、`scripts/start.sh`：便捷启动脚本（切回仓库根目录后执行 `npm start`）。

## Cloudflare Pages + D1 版本

- `functions/api/[[path]].js`：一个 catch-all 函数实现所有 `/api/*` 接口。
- `functions/index.js`：从 D1 读取数据，用预编译模板渲染首页。
- `functions/print.js`、`functions/download/pdf.js`：打印相关页面。
- `functions/lib/init.mjs`：所有 Functions 入口统一调用，首次请求时自动建表；仅在空库且无 `gmzz_meta` 标记时原子写入种子数据，后续请求不会覆盖已有内容。
- `public/`：登录、注册、用户中心、后台、下载页等静态资源，由 `npm run build` 从 `templates/` 同步生成。
- `public/assets/theme.css`、`theme.js`：共享主题系统。前者定义 5 套 CSS 变量（`html[data-theme]`）与通用组件（按钮、卡片、表单、顶栏、表格等），后者实现右下角切换面板与偏好持久化（Cookie + localStorage + `/api/theme`）。所有页面只引用这两个文件即可获得一致外观与主题切换能力。
- `pages-shared/`：Pages 专用 ESM 模块。`scripts/build.js` 会把 `node/data.js` 转成 `pages-shared/data.mjs`，把 `templates/index.ejs` 预编译为 `pages-shared/index-template.generated.mjs`，并生成 `pages-shared/init-sql.generated.mjs`（自动初始化用的 SQL 语句数组）。Workers 运行时禁止 `new Function`，因此模板必须在构建期编译。
- `d1/`：数据库结构与种子数据。Pages 版没有文件系统，备份与 Markdown 导出分别存入 `backups`、`exports` 表。

> `functions/` 与 `public/` 位于仓库根目录是 Cloudflare Pages 的约定（Functions 目录与构建输出目录），不随其他目录一起嵌套。

## 前后端路径约定

所有会改变状态或需要鉴权的表单请求统一使用 `/api/*`：

| 页面动作 | 统一接口 |
| --- | --- |
| 登录表单 | `POST /api/login` |
| 注册表单 | `POST /api/register` |
| 用户改密 | `POST /api/user/change-password` |
| 登出 | `GET /api/logout` |

这样同一份 `templates/` / `public/` 页面即可在 Node 与 Pages 两种后端上直接工作。

## Python 历史版本

Python（Flask）实现已移至分支 `gmzz-python`：<https://github.com/fantasycat6/gmzz/tree/gmzz-python>

该分支以仓库根目录保存原 Flask 项目，不参与主分支的默认构建与部署。若需要从 Python 版重新同步页面模板，可先检出该分支，再在主分支运行：

```bash
node scripts/extract-templates.js <python-app.py 路径>
npm run build
```
