-- 诡秘之主 D1 数据库结构（Node 本地 SQLite 与 Cloudflare D1 共用）
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user',
  theme TEXT DEFAULT 'parchment',
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS backgrounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  world_view TEXT, history TEXT, potion_system TEXT, organizations TEXT
);
CREATE TABLE IF NOT EXISTS pathways (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  english TEXT, alias TEXT, symbol TEXT,
  feature TEXT, related_chars TEXT, myth_form TEXT, color TEXT
);
CREATE TABLE IF NOT EXISTS sequences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pathway_id INTEGER NOT NULL REFERENCES pathways(id) ON DELETE CASCADE,
  seq_num INTEGER NOT NULL,
  name TEXT NOT NULL,
  ability TEXT, main_material TEXT, aux_material TEXT, potion_look TEXT,
  ritual TEXT, role_rules TEXT, feature_look TEXT, myth_form TEXT
);
-- Pages 版没有文件系统，备份与导出存入 D1
CREATE TABLE IF NOT EXISTS backups (
  name TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS exports (
  name TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  created_at TEXT
);
-- Pages 首次请求自动初始化标记，避免重复写入种子数据
CREATE TABLE IF NOT EXISTS gmzz_meta (
  key TEXT PRIMARY KEY,
  value TEXT
);
