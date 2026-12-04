# Cloudflare Pages + D1 部署指南

本仓库已包含 Pages Functions、D1 结构、种子数据以及静态构建脚本，可直接在 Cloudflare Pages 上运行，无需运行 Node 服务。

## 1. 准备

```bash
npm install
npx wrangler login
```

确认 `wrangler.toml`：

```toml
name = "gmzz"
pages_build_output_dir = "public"
compatibility_date = "2026-12-04"

[[d1_databases]]
binding = "DB"
database_name = "gmzz"
database_id = "REPLACE_WITH_D1_DATABASE_ID"
```

- `SESSION_SECRET` 不要写在 `wrangler.toml` 中，使用 Pages Secret 配置（见第 3 步）。
- 将 `database_id` 换成第 2 步创建数据库时返回的值。

### 设置会话密钥

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" | npx wrangler pages secret put SESSION_SECRET --project-name gmzz
```

Cloudflare Workers 的 PBKDF2 最多支持 100000 次迭代，因此 Pages/D1 端密码哈希统一使用 100000 次；Node 本地版仍兼容 600000 次的 Werkzeug 哈希。

## 2. 创建 D1

```bash
npx wrangler d1 create gmzz
```

把返回的 `database_id` 填入 `wrangler.toml`（Pages 控制台绑定数据库时也需要它）。

如需修改默认管理员密码，先设置环境变量再构建：

```bash
# macOS / Linux
SEED_ADMIN_PASSWORD='你的强密码' npm run build

# Windows PowerShell
$env:SEED_ADMIN_PASSWORD='你的强密码'; npm run build
```

**远端数据库无需手动执行 `schema.sql` 或 `seed.sql`。** Pages Functions 会在首次请求时自动建表；若库为空则原子写入 22 条途径 / 220 个序列与管理员账号，并通过 `gmzz_meta` 标记避免重复写入。已有数据不会被覆盖。

只有需要**强制全量重置**时才手动执行（会清空途径、序列、背景、用户，请谨慎）：

```bash
npx wrangler d1 execute gmzz --remote --file=d1/schema.sql
npx wrangler d1 execute gmzz --remote --file=d1/seed.sql
```

## 3. 本地验证

```bash
npm run build
npm run cf:dev
```

默认访问 <http://127.0.0.1:8788>。首次打开首页即会触发自动初始化，应能看到 22 条途径，并可使用 `admin / admin`（或自定义种子密码）登录后台。本地库如需重置，可先执行上面两条 `--local` 命令。

## 4. 部署

### 方式 A：CLI 直接部署

```bash
npm run cf:deploy
```

部署完成后 Wrangler 会给出 `*.pages.dev` 地址。

### 方式 B：连接 GitHub 自动部署

仓库：`https://github.com/fantasycat6/gmzz`

在 Cloudflare Pages 新建项目并选择该仓库，构建设置：

| 设置项 | 值 |
| --- | --- |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `public` |
| Node.js 版本 | 22 |
| 环境变量 `SESSION_SECRET` | 随机强字符串 |
| 环境变量 `SEED_ADMIN_PASSWORD`（可选） | 首次初始化时的管理员密码；不填则用默认值 |

同时在 Pages 项目的 **Settings → Functions → D1 database bindings** 添加绑定：

- Variable name: `DB`
- D1 database: `gmzz`

> 若已经把真实的 `database_id` 写入 `wrangler.toml`，绑定也可由配置文件提供；两种方式任选其一，避免冲突。绑定完成后无需再执行 `d1 execute`：首次访问首页或任一 API 时会自动初始化空库。

## 5. 部署后检查

1. 打开首页，确认途径与序列正常显示。
2. 打开 `/login`，使用种子管理员登录，进入 `/admin`。
3. 在后台修改管理员密码。
4. 测试“创建备份”“恢复”“序列编辑”等功能，确认 D1 绑定生效。
5. 打开 `/download/pdf`，确认浏览器打印对话框可用。

## 注意事项

- Pages Functions 运行在 Workers 运行时，没有文件系统、不支持 `new Function`；因此首页模板在构建期预编译为 `pages-shared/index-template.generated.mjs`。
- Pages 版备份与 Markdown 导出存于 D1 的 `backups` / `exports` 表，不产生本地文件。
- `npm run build` 会覆盖 `public/`、`pages-shared/data.mjs`、`pages-shared/index-template.generated.mjs` 和 `d1/seed.sql`，不要手工编辑这些生成文件。
- 站点内容基于《诡秘之主》设定整理，请仅用于个人学习与非商业用途。
