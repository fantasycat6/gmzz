# API 接口

Node 版（`node/server.js`）与 Cloudflare Pages 版（`functions/api/[[path]].js`）实现同一组 `/api/*` 路由。鉴权使用签名 Cookie `gmzz_session`。

## 公共接口

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| POST | `/api/login` | 登录，成功后跳转 `/admin` 或 `/user` | 否 |
| POST | `/api/register` | 注册用户 | 否 |
| GET | `/api/logout` | 清除会话并跳转首页 | 否 |
| GET | `/api/user/status` | 当前登录状态（登录后含 `theme` 字段） | 否 |
| GET | `/api/theme` | 读取当前主题（游客返回 `parchment`） | 否 |
| POST | `/api/theme` | 保存主题偏好，body `{ "theme": "mystic\|parchment\|abyss\|crimson\|aurora" }` | 用户 |
| POST | `/api/user/change-password` | 修改当前用户密码 | 用户 |
| POST | `/api/export-md` | 生成 Markdown 快照 | 否 |
| GET | `/api/exports` | 列出 Markdown 导出 | 否 |
| GET | `/api/download/md-file` | 下载 Markdown 附件 | 用户 |

## 管理接口

以下接口均要求管理员会话；未登录跳转 `/login`，普通用户跳转 `/user`。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/admin/stats` | 统计概览 |
| GET / POST | `/api/admin/pathways` | 途径列表 / 新建 |
| GET / PUT / DELETE | `/api/admin/pathway/:id` | 途径详情 / 更新 / 删除 |
| GET | `/api/admin/pathway/:id/sequences` | 某途径下的序列 |
| GET / POST | `/api/admin/sequences` | 序列列表 / 新建 |
| GET / PUT / DELETE | `/api/admin/sequence/:id` | 序列详情 / 更新 / 删除 |
| POST | `/api/admin/backup` | 创建备份 |
| GET | `/api/admin/backups` | 备份列表 |
| GET | `/api/admin/backup/download/:name` | 下载备份 |
| POST | `/api/admin/backup/restore/:name` | 从备份恢复 |
| POST | `/api/admin/backup/upload` | 上传备份并恢复（multipart，字段名 `file`） |
| DELETE | `/api/admin/backup/:name` | 删除备份 |
| POST | `/api/admin/change-password` | 修改管理员密码 |

## 页面路由

| 路径 | 说明 | 实现方式 |
| --- | --- | --- |
| `/` | 首页 | Node: EJS 渲染；Pages: `functions/index.js` |
| `/login` `/register` | 登录 / 注册 | 静态页面 |
| `/user` | 用户中心 | Node: EJS；Pages: 静态页 + 状态接口 |
| `/admin` | 管理后台 | 静态页面 + 管理接口 |
| `/print` | 打印页 | 动态渲染，需登录 |
| `/download/md` | 下载说明页 | 静态页面 |
| `/download/pdf` | PDF | 与 `/print` 完全相同的美化打印版样式；Node: 浏览器无头生成真实 PDF；Pages: 返回该 HTML 并自动唤起打印对话框 |

## 差异说明

- Pages 版无文件系统，备份与导出存于 D1 的 `backups`、`exports` 表。
- Pages 版无法在服务端调用浏览器生成 PDF，因此通过浏览器“打印 / 另存为 PDF”完成。
- Node 版额外保留 `/login`、`/register`、`/logout`、`/user/change-password` 等旧路径作为兼容别名。
