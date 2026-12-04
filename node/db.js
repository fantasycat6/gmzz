// SQLite 数据访问层（使用 Node.js 内置 node:sqlite，无需原生编译依赖）
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DB_PATH = path.join(DATA_DIR, 'gmzz.db');
const SEED_PATH = path.join(DATA_DIR, 'sequences.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const EXPORT_DIR = path.join(ROOT, 'exports');

for (const dir of [DATA_DIR, BACKUP_DIR, EXPORT_DIR]) fs.mkdirSync(dir, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  role VARCHAR(20) DEFAULT 'user',
  theme VARCHAR(30) DEFAULT 'mystic',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS backgrounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  world_view TEXT, history TEXT, potion_system TEXT, organizations TEXT
);
CREATE TABLE IF NOT EXISTS pathways (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(50) UNIQUE NOT NULL,
  english VARCHAR(50), alias VARCHAR(50), symbol VARCHAR(100),
  feature TEXT, related_chars TEXT, myth_form TEXT, color VARCHAR(20)
);
CREATE TABLE IF NOT EXISTS sequences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pathway_id INTEGER NOT NULL REFERENCES pathways(id) ON DELETE CASCADE,
  seq_num INTEGER NOT NULL,
  name VARCHAR(50) NOT NULL,
  ability TEXT, main_material TEXT, aux_material TEXT, potion_look TEXT,
  ritual TEXT, role_rules TEXT, feature_look TEXT, myth_form TEXT
);
`);

// 旧库迁移：为已有 users 表补充 theme 列
try { db.prepare('SELECT theme FROM users LIMIT 1').get(); }
catch { db.exec("ALTER TABLE users ADD COLUMN theme VARCHAR(30) DEFAULT 'mystic'"); }

// Werkzeug(pbkdf2:sha256:iterations$salt$hex) 兼容，旧账号无需改密码即可登录
function hashPassword(password) {
  const salt = crypto.randomBytes(12).toString('base64url').slice(0, 16);
  const hash = crypto.pbkdf2Sync(String(password), salt, 600000, 32, 'sha256').toString('hex');
  return `pbkdf2:sha256:600000$${salt}$${hash}`;
}

function checkPassword(stored, password) {
  try {
    const [prefix, salt, hex] = String(stored).split('$');
    const [method, alg, iterations] = String(prefix).split(':');
    if (method !== 'pbkdf2' || alg !== 'sha256') return false;
    const expected = Buffer.from(hex, 'hex');
    const actual = crypto.pbkdf2Sync(String(password), salt, Number(iterations), expected.length, 'sha256');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function seedUsers() {
  if (db.prepare('SELECT COUNT(*) AS c FROM users').get().c > 0) return;
  const admin = db.prepare("SELECT id FROM users WHERE username = 'admin'").get();
  if (!admin) {
    db.prepare('INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
      .run('admin', hashPassword("123456kl;'"), 'admin', nowString());
    console.log('✅ 默认管理员账号已创建: admin / 123456kl;\'');
  }
}

function nowString() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const SEQUENCE_FIELDS = [
  '主材料', '辅助材料', '魔药外观', '晋升仪式', '扮演守则', '非凡特性外观', '神话生物形态'
];
const SEQ_COLUMNS = {
  '能力': 'ability', '主材料': 'main_material', '辅助材料': 'aux_material',
  '魔药外观': 'potion_look', '晋升仪式': 'ritual', '扮演守则': 'role_rules',
  '非凡特性外观': 'feature_look', '神话生物形态': 'myth_form'
};

// 清空内容表（保留 users），从 JSON 快照导入，供备份恢复使用
function importFromJson(data) {
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM sequences; DELETE FROM pathways; DELETE FROM backgrounds;');
    const bg = data['背景设定'] || {};
    db.prepare('INSERT INTO backgrounds (world_view, history, potion_system, organizations) VALUES (?, ?, ?, ?)')
      .run(bg['世界观'] || '', bg['历史背景'] || '', bg['魔药体系'] || '', bg['重要组织'] || '');
    const insertPath = db.prepare('INSERT INTO pathways (name, english, alias, symbol, feature, related_chars, myth_form, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const insertSeq = db.prepare(`INSERT INTO sequences (pathway_id, seq_num, name, ${Object.values(SEQ_COLUMNS).join(', ')}) VALUES (?, ?, ?, ${Object.values(SEQ_COLUMNS).map(() => '?').join(', ')})`);
    for (const p of data['途径'] || []) {
      const info = insertPath.run(
        p['名称'] || '', p['英文'] || '', p['别名'] || '', p['象征物'] || '',
        p['特点'] || '', p['相关人物'] || '', p['神话生物形态'] || '', p['颜色'] || '#4facfe'
      );
      const pid = Number(info.lastInsertRowid);
      for (const s of p['序列'] || []) {
        insertSeq.run(pid, s['序号'] ?? 9, s['名称'] || '', ...Object.entries(SEQ_COLUMNS).map(([key, col]) => s[key] || ''));
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function ensureSeedData() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM pathways').get().c;
  if (count > 0) {
    console.log(`✅ 数据库已就绪！共 ${count} 条途径`);
    return;
  }
  if (!fs.existsSync(SEED_PATH)) {
    console.log('❌ 未找到数据文件 data/sequences.json');
    return;
  }
  console.log('📦 数据库为空，正在从 JSON 导入数据...');
  importFromJson(JSON.parse(fs.readFileSync(SEED_PATH, 'utf8')));
  console.log(`✅ 导入完成！共 ${db.prepare('SELECT COUNT(*) AS c FROM pathways').get().c} 条途径`);
}

function loadData() {
  const bg = db.prepare('SELECT * FROM backgrounds ORDER BY id LIMIT 1').get();
  const background = bg ? {
    '世界观': bg.world_view || '', '历史背景': bg.history || '',
    '魔药体系': bg.potion_system || '', '重要组织': bg.organizations || ''
  } : {};
  const rows = db.prepare(`
    SELECT s.* FROM sequences s
    JOIN pathways p ON p.id = s.pathway_id
    ORDER BY p.id, s.seq_num DESC
  `).all();
  const byPath = new Map();
  for (const s of rows) {
    if (!byPath.has(s.pathway_id)) byPath.set(s.pathway_id, []);
    byPath.get(s.pathway_id).push({
      '序号': s.seq_num, '名称': s.name,
      '能力': s.ability || '', '主材料': s.main_material || '', '辅助材料': s.aux_material || '',
      '魔药外观': s.potion_look || '', '晋升仪式': s.ritual || '', '扮演守则': s.role_rules || '',
      '非凡特性外观': s.feature_look || '', '神话生物形态': s.myth_form || ''
    });
  }
  const paths = db.prepare('SELECT * FROM pathways ORDER BY id').all().map(p => ({
    '名称': p.name, '英文': p.english || '', '别名': p.alias || '', '象征物': p.symbol || '',
    '特点': p.feature || '', '相关人物': p.related_chars || '', '神话生物形态': p.myth_form || '',
    '颜色': p.color || '#4facfe', '序列': byPath.get(p.id) || []
  }));
  return { '背景设定': background, '途径': paths };
}

function exportData() {
  return loadData();
}

function toUserDto(row) {
  if (!row) return null;
  return {
    id: row.id, username: row.username, role: row.role,
    created_at: row.created_at ? new Date(row.created_at).toLocaleString('zh-CN', { hour12: false }) : ''
  };
}

module.exports = {
  db, ROOT, DATA_DIR, BACKUP_DIR, EXPORT_DIR, DB_PATH, SEED_PATH,
  hashPassword, checkPassword, seedUsers, ensureSeedData, importFromJson,
  loadData, exportData, toUserDto, nowString,
  findUserById: id => db.prepare('SELECT * FROM users WHERE id = ?').get(id),
  findUserByName: name => db.prepare('SELECT * FROM users WHERE username = ?').get(name),
  setUserPassword: (id, hash) => db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, id),
  getUserTheme: id => {
    const row = db.prepare('SELECT theme FROM users WHERE id = ?').get(id);
    return row?.theme || 'mystic';
  },
  setUserTheme: (id, theme) => db.prepare('UPDATE users SET theme = ? WHERE id = ?').run(theme, id)
};
