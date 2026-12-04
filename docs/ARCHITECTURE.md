# 架构说明

仓库同时维护三套运行形态，业务数据与页面结构保持一致：

```text
                    ┌──────────────────────┐
                    │   templates/ + data/ │
                    └──────────┬───────────┘
                               │ npm run build
              ┌────────────────┼────────────────┐
              ▼                ▼                ▼
   ┌────────────────┐ ┌────────────────┐ ┌────────────────┐
   │ Node（主）      │ │ Pages + D1     │ │ Python（副）    │
   │ server.js      │ │ functions/     │ │ python/app.py  │
   │ Express        │ │ Pages Functions│ │ Flask          │
   │ lib/ (node:sqlite) │ shared/ (ESM) │ │ SQLite         │
   │ data/gmzz.db   │ │ D1 数据库       │ │ data/gmzz.db   │
   └────────────────┘ └────────────────┘ └────────────────┘
```

## Node 主版本

- `server.js`：注册全部页面与 `/api/*` 路由。
- `lib/db.js`：使用 Node 22 内置 `node:sqlite` 访问本地 `data/gmzz.db`；首次启动自动从 `data/sequences.json` 导入。
- `lib/auth.js`：签名 Cookie 会话；密码哈希兼容 Werkzeug 的 `pbkdf2:sha256:600000$salt$hex`，因此旧账号可直接登录。
- `lib/data.js`：Markdown、打印页与简洁打印版 HTML 生成。
- `templates/`：EJS / HTML 页面，由 `tools/extract-templates.js` 从 Python 版抽取并转换，便于两份实现保持同步。

## Cloudflare Pages + D1 版本

- `functions/api/[[path]].js`：一个 catch-all 函数实现所有 `/api/*` 接口。
- `functions/index.js`：从 D1 读取数据，用预编译模板渲染首页。
- `functions/print.js`、`functions/download/pdf.js`：打印相关页面。
- `functions/lib/init.mjs`：所有 Functions 入口统一调用，首次请求时自动建表；仅在空库且无 `gmzz_meta` 标记时原子写入种子数据，后续请求不会覆盖已有内容。
- `public/`：登录、注册、用户中心、后台、下载页等静态资源，由 `npm run build` 从 `templates/` 同步生成。
- `shared/`：ESM 模块。`tools/build.js` 会把 `lib/data.js` 转成 `shared/data.mjs`，把 `templates/index.ejs` 预编译为 `shared/index-template.generated.mjs`，并生成 `shared/init-sql.generated.mjs`（自动初始化用的 SQL 语句数组）。Workers 运行时禁止 `new Function`，因此模板必须在构建期编译。
- `d1/`：数据库结构与种子数据。Pages 版没有文件系统，备份与 Markdown 导出分别存入 `backups`、`exports` 表。

## 前后端路径约定

所有会改变状态或需要鉴权的表单请求统一使用 `/api/*`：

| 页面动作 | 统一接口 |
| --- | --- |
| 登录表单 | `POST /api/login` |
| 注册表单 | `POST /api/register` |
| 用户改密 | `POST /api/user/change-password` |
| 登出 | `GET /api/logout` |

这样同一份 `templates/` / `public/` 页面即可在 Node 与 Pages 两种后端上直接工作。

## Python 副版本

`python/` 保留原 Flask 实现与数据脚本，仅作为历史参考与数据对照，不参与默认构建与部署。需要从 Python 版重新同步页面时运行：

```bash
node tools/extract-templates.js python/app.py
npm run build
```
