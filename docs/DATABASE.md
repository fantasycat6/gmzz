# 数据库与数据迁移

## 表结构

Node 本地 SQLite 与 Cloudflare D1 使用同一套结构，定义见 `d1/schema.sql`：

| 表 | 说明 |
| --- | --- |
| `users` | 用户、密码哈希、角色、创建时间、`theme` 主题偏好（默认 `parchment`） |
| `backgrounds` | 世界背景 |
| `pathways` | 22 条途径 |
| `sequences` | 220 个序列，外键关联途径 |
| `backups` | Pages 版专用，备份 JSON 快照 |
| `exports` | Pages 版专用，Markdown 导出记录 |
| `gmzz_meta` | Pages 版专用，首次初始化标记，避免重复写入种子 |

Node 版备份以文件形式存于 `data/backups/`，导出 Markdown 存于 `exports/`；Pages 版改为写入 `backups`、`exports` 表，接口行为保持一致。

## 数据源

`data/sequences.json` 是唯一内容源，包含背景设定与全部途径 / 序列。Node 版首次启动或数据库为空时自动导入；Pages 版在首次请求时自动建表，若数据库为空则写入初始数据，并通过 `gmzz_meta` 标记避免重复覆盖。

修改数据后重新生成 Pages 种子：

```bash
npm run build
```

`scripts/build.js` 会按当前 `data/sequences.json` 重新生成 `d1/seed.sql`（手动全量重置用）与 `pages-shared/init-sql.generated.mjs`（Pages 首次自动初始化用），同时生成默认管理员哈希。可通过环境变量 `SEED_ADMIN_PASSWORD` 指定种子密码。

## 主题偏好存储

`users.theme` 保存登录用户选择的主题 ID（`mystic` / `parchment` / `abyss` / `crimson` / `aurora`），默认 `parchment`。`/api/user/status` 与 `/api/theme` 会返回该值，页面加载时由 `theme.js` 自动应用。

- 旧库迁移：Node 版启动时检测 `users` 表是否缺少 `theme` 列，缺少则 `ALTER TABLE` 补上；Pages 版在 `functions/lib/init.mjs` 首次初始化时用 `PRAGMA table_info` 检测并补列。
- 游客未登录时无法写库，主题选择存于 Cookie `gmzz_theme` + localStorage，服务端渲染首页可读取 Cookie 以避免主题闪烁。
- 视觉样式定义在 `public/assets/theme.css`，切换逻辑在 `public/assets/theme.js`，二者由 Express 挂载在 `/assets`，Pages 版则作为静态资源直接提供。

## 密码兼容性

密码格式为 `pbkdf2:sha256:<iterations>$<salt>$<hex>`：

- Node 版用 `crypto.pbkdf2Sync` 校验（同步），兼容 Werkzeug 2.3 默认的 `600000` 次迭代，旧 Python 账号无需改密码即可迁移。
- Pages 版用 Web Crypto `crypto.subtle.deriveBits` 校验（异步）；Workers 最多支持 `100000` 次迭代，因此 Pages/D1 端新建账号与种子哈希统一使用 `100000` 次。
- 从 Python/Node 库直接导入 `600000` 次哈希到 D1 时，该账号需要在 Pages 端重置密码后才能登录。

⚠️ 种子里的默认管理员密码仅供本地开发。部署后请立即通过后台“修改密码”更新。

## 本地 D1 常用命令

```bash
npx wrangler d1 execute gmzz --local --file=d1/schema.sql
npx wrangler d1 execute gmzz --local --file=d1/seed.sql
npx wrangler d1 execute gmzz --local --command "SELECT COUNT(*) AS c FROM pathways"

# 恢复到初始种子状态
npx wrangler d1 execute gmzz --local --file=d1/seed.sql
```

## 远端 D1

绑定 D1 后通常**不需要手动初始化**：部署完成后首次访问首页或任一 API，`functions/lib/init.mjs` 会自动建表并写入种子数据。只有强制重置时才需要：

```bash
npx wrangler d1 execute gmzz --remote --file=d1/schema.sql
npx wrangler d1 execute gmzz --remote --file=d1/seed.sql
```

`--remote` 会操作云端数据库，请确认 `wrangler.toml` 中的 `database_id` 正确；`d1/seed.sql` 会清空已有内容。
