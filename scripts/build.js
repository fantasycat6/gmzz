// 构建脚本：同步 Node 版逻辑到 Cloudflare Pages 版并生成静态资源、D1 种子数据。
// 运行：npm run build
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ejs = require('ejs');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const write = (rel, content) => {
  const dest = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content, 'utf8');
  console.log(`已生成 ${rel}`);
};

// 1. node/data.js -> pages-shared/data.mjs（ESM，供 Pages Functions 复用）
let dataSrc = read('node/data.js')
  .replace(/^'use strict';\s*/m, '')
  .replace(/module\.exports\s*=\s*\{[^}]*\};?\s*$/m, '');
for (const name of ['generateMarkdown', 'generatePrintHtml', 'renderPrintPage']) {
  dataSrc = dataSrc.replace(new RegExp(`^function ${name}\\(`, 'm'), `export function ${name}(`);
}
write('pages-shared/data.mjs', dataSrc);

// 2. templates/index.ejs -> 预编译 EJS 函数（Workers 禁止运行时 new Function）
const template = ejs.compile(read('templates/index.ejs'), {
  client: true,
  _with: false,
  destructuredLocals: ['paths', 'background', 'pathways'],
  filename: 'index.ejs'
});
write('pages-shared/index-template.generated.mjs',
  String(template).replace(/^function anonymous/, 'export default function renderIndex') + '\n');

// 3. public/ 静态页面（登录/注册/用户中心/后台/下载页）
const basic = ['login.html', 'register.html', 'admin.html'];
for (const file of basic) write(`public/${file}`, read(`templates/${file}`));
const userHtml = read('templates/user.ejs').replace(/<%= username %>/g, '<span data-username></span>') + `
<script>
fetch('/api/user/status').then(r => r.json()).then(d => {
  if (!d.logged_in) { location.href = '/login'; return; }
  document.querySelectorAll('[data-username]').forEach(el => el.textContent = d.username);
});
</script>
`;
write('public/user.html', userHtml);
write('public/download/md.html', read('templates/download.html'));

// 4. D1 种子数据：默认管理员 + 全部途径/序列
const q = v => `'${String(v ?? '').replace(/'/g, "''")}'`;
const DEFAULT_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "123456kl;'";
const salt = crypto.randomBytes(12).toString('base64url').slice(0, 16);
const hash = `pbkdf2:sha256:600000$${salt}$${crypto.pbkdf2Sync(DEFAULT_ADMIN_PASSWORD, salt, 600000, 32, 'sha256').toString('hex')}`;
const data = JSON.parse(read('data/sequences.json'));
const bg = data['背景设定'] || {};
const backgroundValues = [q(bg['世界观']), q(bg['历史背景']), q(bg['魔药体系']), q(bg['重要组织'])].join(', ');
const userInsert = `INSERT INTO users (username, password_hash, role, created_at) VALUES ('admin', ${q(hash)}, 'admin', datetime('now'))`;
const backgroundInsert = `INSERT INTO backgrounds (world_view, history, potion_system, organizations) VALUES (${backgroundValues})`;

// 手动全量重置用：先清空再写入
const sql = [
  '-- 由 npm run build 自动生成，请勿手工编辑',
  'DELETE FROM sequences; DELETE FROM pathways; DELETE FROM backgrounds; DELETE FROM users;',
  `${userInsert};`,
  `${backgroundInsert};`
];

// Pages 首次请求自动初始化用：每条都是单条语句，且可重复执行不覆盖已有数据
const seedStatements = [
  `INSERT OR IGNORE INTO users (username, password_hash, role, created_at) VALUES ('admin', ${q(hash)}, 'admin', datetime('now'))`,
  `INSERT INTO backgrounds (world_view, history, potion_system, organizations) SELECT ${backgroundValues} WHERE NOT EXISTS (SELECT 1 FROM backgrounds)`
];

const seqColumns = ['ability', 'main_material', 'aux_material', 'potion_look', 'ritual', 'role_rules', 'feature_look', 'myth_form'];
const seqKeys = ['能力', '主材料', '辅助材料', '魔药外观', '晋升仪式', '扮演守则', '非凡特性外观', '神话生物形态'];
let pathId = 0, seqId = 0;
for (const p of data['途径'] || []) {
  pathId++;
  const pathSql = `INSERT INTO pathways (id, name, english, alias, symbol, feature, related_chars, myth_form, color) VALUES (${pathId}, ${q(p['名称'])}, ${q(p['英文'])}, ${q(p['别名'])}, ${q(p['象征物'])}, ${q(p['特点'])}, ${q(p['相关人物'])}, ${q(p['神话生物形态'])}, ${q(p['颜色'] || '#4facfe')})`;
  sql.push(`${pathSql};`);
  seedStatements.push(`INSERT OR IGNORE ${pathSql.slice('INSERT '.length)}`);
  for (const s of p['序列'] || []) {
    seqId++;
    const seqSql = `INSERT INTO sequences (id, pathway_id, seq_num, name, ${seqColumns.join(', ')}) VALUES (${seqId}, ${pathId}, ${Number(s['序号'] ?? 9)}, ${q(s['名称'])}, ${seqKeys.map(k => q(s[k])).join(', ')})`;
    sql.push(`${seqSql};`);
    seedStatements.push(`INSERT OR IGNORE ${seqSql.slice('INSERT '.length)}`);
  }
}
write('d1/seed.sql', sql.join('\n') + '\n');
const schemaStatements = read('d1/schema.sql')
  .split(';')
  .map(part => part.split('\n').filter(line => !line.trim().startsWith('--')).join('\n').trim())
  .filter(Boolean);
write('pages-shared/init-sql.generated.mjs',
  '// 由 npm run build 自动生成，请勿手工编辑\n' +
  `export const SCHEMA_STATEMENTS = ${JSON.stringify(schemaStatements, null, 2)};\n` +
  `export const SEED_STATEMENTS = ${JSON.stringify(seedStatements, null, 2)};\n`);
console.log(`种子数据：${pathId} 条途径 / ${seqId} 个序列`);
