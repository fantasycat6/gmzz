// 诡秘之主 - 序列途径大全（Node.js 版服务入口）
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const express = require('express');
const ejs = require('ejs');
const multer = require('multer');

const store = require('./db');
const {
  ROOT, BACKUP_DIR, EXPORT_DIR, db, loadData, exportData, importFromJson,
  hashPassword, checkPassword, seedUsers, ensureSeedData, nowString,
  findUserById, findUserByName, setUserPassword, getUserTheme, setUserTheme
} = store;
const auth = require('./auth');
const { generateMarkdown, renderPrintPage } = require('./data');

seedUsers();
ensureSeedData();

const app = express();
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '20mb' }));
app.use('/static', express.static(path.join(ROOT, 'public')));
app.use('/assets', express.static(path.join(ROOT, 'public', 'assets')));
app.get('/favicon.ico', (req, res) => {
  res.sendFile(path.join(ROOT, 'public', 'favicon.ico'), {
    headers: { 'Content-Type': 'image/vnd.microsoft.icon', 'Cache-Control': 'public, max-age=86400' }
  });
});
app.set('view engine', 'ejs');
app.set('views', path.join(ROOT, 'templates'));

const PAGE = f => path.join(ROOT, 'templates', f);
const safeName = name => path.basename(String(name || '')).replace(/[\\/]/g, '');
const dataOf = () => loadData();
const notFound = res => res.status(404).json({ success: false, message: '记录不存在' });

// ---------------- 认证页面 ----------------
app.get('/login', (req, res) => {
  const session = auth.getSession(req);
  if (session) return res.redirect(session.role === 'admin' ? '/admin' : '/user');
  res.sendFile(PAGE('login.html'));
});

function loginHandler(req, res) {
  const { username, password } = req.body || {};
  const user = findUserByName(username);
  if (!user || !checkPassword(user.password_hash, password)) {
    return res.type('html').send(auth.alertGo('用户名或密码错误', '/login'));
  }
  auth.setSession(res, user);
  res.redirect(user.role === 'admin' ? '/admin' : '/user');
}
app.post('/login', loginHandler);
app.post('/api/login', loginHandler);

app.get('/register', (req, res) => {
  if (auth.getSession(req)) return res.redirect('/');
  res.sendFile(PAGE('register.html'));
});

function registerHandler(req, res) {
  const { username, password, confirm_password: confirm } = req.body || {};
  if (password !== confirm) return res.type('html').send(auth.alertGo('两次密码不一致', '/register'));
  if (!username || username.length < 3 || !password || password.length < 6) {
    return res.type('html').send(auth.alertGo('用户名至少3字符，密码至少6字符', '/register'));
  }
  if (findUserByName(username)) return res.type('html').send(auth.alertGo('用户名已存在', '/register'));
  db.prepare('INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
    .run(username, hashPassword(password), 'user', nowString());
  res.type('html').send(auth.alertGo('注册成功！请登录', '/login'));
}
app.post('/register', registerHandler);
app.post('/api/register', registerHandler);

function logoutHandler(req, res) {
  auth.clearSession(res);
  res.redirect('/');
}
app.get('/logout', logoutHandler);
app.get('/api/logout', logoutHandler);

app.get('/user', auth.requireLogin, (req, res) => {
  if (req.session.role === 'admin') return res.redirect('/admin');
  res.render('user', { username: req.session.username });
});

function changePasswordHandler(req, res) {
  const { current_password, new_password, confirm_password } = req.body || {};
  if (new_password !== confirm_password) return res.type('html').send(auth.alertBack('两次密码不一致'));
  if (!new_password || new_password.length < 6) return res.type('html').send(auth.alertBack('密码至少6字符'));
  const user = findUserById(req.session.user_id);
  if (!user || !checkPassword(user.password_hash, current_password)) {
    return res.type('html').send(auth.alertBack('当前密码错误'));
  }
  setUserPassword(user.id, hashPassword(new_password));
  res.type('html').send(auth.alertGo('密码修改成功', '/user'));
}
app.post('/user/change-password', auth.requireLogin, changePasswordHandler);
app.post('/api/user/change-password', auth.requireLogin, changePasswordHandler);

const VALID_THEMES = ['mystic', 'parchment', 'abyss', 'crimson', 'aurora'];

app.get('/api/user/status', (req, res) => {
  const session = auth.getSession(req);
  res.json(session
    ? { logged_in: true, username: session.username, role: session.role, theme: getUserTheme(session.user_id) }
    : { logged_in: false });
});

// 主题偏好：登录用户存数据库；游客仅用 Cookie（theme.js 已写入），这里返回默认
app.get('/api/theme', (req, res) => {
  const session = auth.getSession(req);
  res.json({ theme: session ? getUserTheme(session.user_id) : 'parchment' });
});

app.post('/api/theme', auth.requireLogin, (req, res) => {
  const theme = req.body?.theme;
  if (!VALID_THEMES.includes(theme)) return res.status(400).json({ success: false, message: '无效的主题' });
  setUserTheme(req.session.user_id, theme);
  res.json({ success: true, theme });
});

// ---------------- 首页与导出 ----------------
app.get('/', (req, res) => {
  const data = dataOf();
  res.render('index', {
    paths: data['途径'],
    background: data['背景设定'],
    pathways: data['途径'].map(p => p['名称'])
  });
});

app.post('/api/export-md', (req, res) => {
  try {
    const timestamp = nowString().replace(/[-: ]/g, '');
    const filename = `诡秘之主_序列途径_${timestamp}.md`;
    fs.writeFileSync(path.join(EXPORT_DIR, filename), generateMarkdown(dataOf()), 'utf8');
    res.json({ success: true, filename, path: path.join(EXPORT_DIR, filename) });
  } catch (err) {
    res.json({ success: false, message: err.message });
  }
});

app.get('/api/exports', (req, res) => {
  try {
    const files = fs.readdirSync(EXPORT_DIR)
      .filter(f => f.endsWith('.md'))
      .map(f => {
        const stat = fs.statSync(path.join(EXPORT_DIR, f));
        return { name: f, size: stat.size, time: stat.mtime.toLocaleString('zh-CN', { hour12: false }) };
      })
      .sort((a, b) => b.time.localeCompare(a.time));
    res.json({ success: true, files });
  } catch (err) {
    res.json({ success: false, message: err.message });
  }
});

app.get('/api/download/md-file', auth.requireLogin, (req, res) => {
  res.set('Content-Type', 'text/markdown; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename=lord_of_mysteries.md');
  res.send(generateMarkdown(dataOf()));
});

app.get('/download/md', auth.requireLogin, (req, res) => res.sendFile(PAGE('download.html')));

app.get('/print', auth.requireLogin, (req, res) => {
  res.type('html').send(renderPrintPage(dataOf()));
});

// 优先使用本机 Chrome/Edge 无头模式生成 PDF；未安装浏览器时回退到打印对话框
app.get('/download/pdf', auth.requireLogin, (req, res) => {
  const html = renderPrintPage(dataOf()) + '<style>.print-btn{display:none!important}</style>';
  const tmpHtml = path.join(os.tmpdir(), `gmzz-print-${process.pid}-${Date.now()}.html`);
  const tmpPdf = tmpHtml.replace(/\.html$/, '.pdf');
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ].filter(Boolean);
  const browser = candidates.find(p => { try { return fs.existsSync(p); } catch { return false; } });
  if (!browser) {
    return res.type('html').send(html + '<script>window.addEventListener("load",()=>window.print())</script>');
  }
  fs.writeFileSync(tmpHtml, html, 'utf8');
  const child = spawn(browser, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--no-pdf-header-footer',
    `--print-to-pdf=${tmpPdf}`, `file:///${tmpHtml.replace(/\\/g, '/')}`
  ], { stdio: 'ignore' });
  const cleanup = () => { try { fs.unlinkSync(tmpHtml); } catch {} try { fs.unlinkSync(tmpPdf); } catch {} };
  child.on('close', () => {
    if (fs.existsSync(tmpPdf)) {
      res.download(tmpPdf, '诡秘之主_序列途径.pdf', () => cleanup());
    } else {
      cleanup();
      res.type('html').send(html + '<script>window.addEventListener("load",()=>window.print())</script>');
    }
  });
  child.on('error', () => {
    cleanup();
    res.type('html').send(html + '<script>window.addEventListener("load",()=>window.print())</script>');
  });
});

app.get('/download/:filename', (req, res) => {
  const file = path.join(EXPORT_DIR, safeName(req.params.filename));
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return res.download(file);
  res.status(404).send('File not found');
});

// ---------------- 管理员后台 ----------------
app.get('/admin', auth.requireAdmin, (req, res) => res.sendFile(PAGE('admin.html')));
app.use('/api/admin', auth.requireAdmin);

app.get('/api/admin/stats', (req, res) => {
  res.json({
    pathways: db.prepare('SELECT COUNT(*) c FROM pathways').get().c,
    sequences: db.prepare('SELECT COUNT(*) c FROM sequences').get().c,
    with_materials: db.prepare("SELECT COUNT(*) c FROM sequences WHERE main_material IS NOT NULL AND main_material != ''").get().c,
    with_rituals: db.prepare("SELECT COUNT(*) c FROM sequences WHERE ritual IS NOT NULL AND ritual != ''").get().c
  });
});

const PATH_FIELDS = ['name', 'english', 'alias', 'symbol', 'feature', 'related_chars', 'myth_form', 'color'];
app.get('/api/admin/pathways', (req, res) => {
  res.json(db.prepare(`
    SELECT p.*, (SELECT COUNT(*) FROM sequences s WHERE s.pathway_id = p.id) AS sequence_count
    FROM pathways p ORDER BY p.id
  `).all());
});

app.post('/api/admin/pathways', (req, res) => {
  const d = req.body || {};
  if (!d.name) return res.status(400).json({ success: false, message: '途径名称不能为空' });
  const info = db.prepare(`INSERT INTO pathways (${PATH_FIELDS.join(', ')}) VALUES (${PATH_FIELDS.map(() => '?').join(', ')})`)
    .run(...PATH_FIELDS.map(f => d[f] ?? (f === 'color' ? '#4facfe' : '')));
  res.json({ success: true, id: Number(info.lastInsertRowid) });
});

app.get('/api/admin/pathway/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM pathways WHERE id = ?').get(req.params.id);
  row ? res.json(row) : notFound(res);
});

app.put('/api/admin/pathway/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM pathways WHERE id = ?').get(req.params.id);
  if (!row) return notFound(res);
  const d = req.body || {};
  const values = PATH_FIELDS.map(f => d[f] !== undefined ? d[f] : row[f]);
  db.prepare(`UPDATE pathways SET ${PATH_FIELDS.map(f => `${f} = ?`).join(', ')} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/pathway/:id', (req, res) => {
  db.prepare('DELETE FROM sequences WHERE pathway_id = ?').run(req.params.id);
  const info = db.prepare('DELETE FROM pathways WHERE id = ?').run(req.params.id);
  res.json({ success: info.changes > 0 });
});

const SEQ_FIELDS = ['seq_num', 'name', 'ability', 'main_material', 'aux_material', 'potion_look', 'ritual', 'role_rules', 'feature_look', 'myth_form'];
app.get('/api/admin/pathway/:id/sequences', (req, res) => {
  res.json(db.prepare('SELECT * FROM sequences WHERE pathway_id = ? ORDER BY seq_num DESC').all(req.params.id));
});

app.get('/api/admin/sequences', (req, res) => {
  res.json(db.prepare('SELECT id, pathway_id, seq_num, name FROM sequences ORDER BY id').all());
});

app.post('/api/admin/sequences', (req, res) => {
  const d = req.body || {};
  const fields = ['pathway_id', ...SEQ_FIELDS];
  if (!d.pathway_id || d.name === undefined) return res.status(400).json({ success: false, message: '途径和序列名称不能为空' });
  const info = db.prepare(`INSERT INTO sequences (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`)
    .run(...fields.map(f => f === 'seq_num' ? Number(d[f] ?? 9) : d[f] ?? ''));
  res.json({ success: true, id: Number(info.lastInsertRowid) });
});

app.get('/api/admin/sequence/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM sequences WHERE id = ?').get(req.params.id);
  row ? res.json(row) : notFound(res);
});

app.put('/api/admin/sequence/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM sequences WHERE id = ?').get(req.params.id);
  if (!row) return notFound(res);
  const d = req.body || {};
  const values = SEQ_FIELDS.map(f => d[f] !== undefined ? d[f] : row[f]);
  db.prepare(`UPDATE sequences SET ${SEQ_FIELDS.map(f => `${f} = ?`).join(', ')} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/sequence/:id', (req, res) => {
  const info = db.prepare('DELETE FROM sequences WHERE id = ?').run(req.params.id);
  res.json({ success: info.changes > 0 });
});

// 备份与恢复
app.post('/api/admin/backup', (req, res) => {
  const timestamp = nowString().replace(/[-: ]/g, '');
  const filename = `gmzz_backup_${timestamp}.json`;
  fs.writeFileSync(path.join(BACKUP_DIR, filename), JSON.stringify(exportData(), null, 2), 'utf8');
  res.json({ success: true, message: `备份已创建: ${filename}` });
});

app.get('/api/admin/backups', (req, res) => {
  const backups = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const stat = fs.statSync(path.join(BACKUP_DIR, f));
      return { name: f, size: Math.floor(stat.size / 1024), time: stat.mtime.toLocaleString('zh-CN', { hour12: false }) };
    })
    .sort((a, b) => b.time.localeCompare(a.time));
  res.json(backups);
});

app.get('/api/admin/backup/download/:name', (req, res) => {
  const file = path.join(BACKUP_DIR, safeName(req.params.name));
  if (!fs.existsSync(file)) return res.status(404).json({ success: false, message: '备份文件不存在' });
  res.download(file);
});

app.post('/api/admin/backup/restore/:name', (req, res) => {
  const file = path.join(BACKUP_DIR, safeName(req.params.name));
  if (!fs.existsSync(file)) return res.json({ success: false, message: '备份文件不存在' });
  try {
    importFromJson(JSON.parse(fs.readFileSync(file, 'utf8')));
    res.json({ success: true, message: '恢复成功!' });
  } catch (err) {
    res.json({ success: false, message: err.message });
  }
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
app.post('/api/admin/backup/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.json({ success: false, message: '没有上传文件' });
  try {
    const data = JSON.parse(req.file.buffer.toString('utf8'));
    importFromJson(data);
    fs.writeFileSync(path.join(BACKUP_DIR, safeName(req.file.originalname)), JSON.stringify(data, null, 2), 'utf8');
    res.json({ success: true, message: '恢复成功!' });
  } catch (err) {
    res.json({ success: false, message: `恢复失败: ${err.message}` });
  }
});

app.delete('/api/admin/backup/:name', (req, res) => {
  const file = path.join(BACKUP_DIR, safeName(req.params.name));
  try {
    if (fs.existsSync(file)) {
      if (fs.statSync(file).isDirectory()) fs.rmSync(file, { recursive: true, force: true });
      else fs.unlinkSync(file);
      return res.json({ success: true, message: '删除成功' });
    }
    res.json({ success: false, message: '备份不存在' });
  } catch (err) {
    res.json({ success: false, message: err.message });
  }
});

app.post('/api/admin/change-password', (req, res) => {
  const { new_password, confirm_password } = req.body || {};
  if (new_password !== confirm_password) return res.json({ success: false, message: '两次密码不一致' });
  if (!new_password || new_password.length < 6) return res.json({ success: false, message: '密码至少6个字符' });
  setUserPassword(req.session.user_id, hashPassword(new_password));
  res.json({ success: true, message: '密码修改成功' });
});

// 兜底错误处理
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).json({ success: false, message: err.message });
});

const PORT = Number(process.env.PORT || 5000);
app.listen(PORT, '0.0.0.0', () => {
  console.log('='.repeat(50));
  console.log('🔮 诡秘之主 - 序列途径大全（Node.js 版）');
  console.log('='.repeat(50));
  console.log(`🚀 服务已启动: http://127.0.0.1:${PORT}`);
  console.log('📂 导出目录:', EXPORT_DIR);
  console.log('🗄️  数据库  :', store.DB_PATH);
  console.log('='.repeat(50));
});
