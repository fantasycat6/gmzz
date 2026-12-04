// Pages Functions 启动时自动初始化 D1：仅在空库且未标记时写入种子数据，重复请求不覆盖已有数据。
import { SCHEMA_STATEMENTS, SEED_STATEMENTS } from '../../pages-shared/init-sql.generated.mjs';

const ready = new WeakSet();

export async function ensureInitialized(env) {
  const db = env && env.DB;
  if (!db) throw new Error('D1 绑定 DB 未配置');
  if (ready.has(db)) return;

  // 建表语句均为 CREATE TABLE IF NOT EXISTS，可安全重复执行
  await db.batch(SCHEMA_STATEMENTS.map(sql => db.prepare(sql)));

  // 旧库迁移：users 表缺少 theme 列时补上（CREATE IF NOT EXISTS 不会改已有表）
  try {
    const cols = (await db.prepare('PRAGMA table_info(users)').all()).results || [];
    if (cols.length && !cols.some(c => c.name === 'theme')) {
      await db.prepare("ALTER TABLE users ADD COLUMN theme TEXT DEFAULT 'parchment'").run();
    }
  } catch {}

  const marker = await db.prepare("SELECT 1 FROM gmzz_meta WHERE key = 'seeded'").first();
  if (!marker) {
    const count = await db.prepare('SELECT COUNT(*) c FROM pathways').first();
    const statements = [
      ...SEED_STATEMENTS.map(sql => db.prepare(sql)),
      db.prepare("INSERT OR IGNORE INTO gmzz_meta (key, value) VALUES ('seeded', '1')")
    ];
    // count 为 0 时批量写入（原子提交）；已有数据时只写入初始化标记
    if (!count || !count.c) await db.batch(statements);
    else await statements[statements.length - 1].run();
  }

  ready.add(db);
}
