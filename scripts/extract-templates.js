// 从 Python 版 app.py 提取页面模板，转换为 Node/EJS 版本。
// 仅在需要重新同步页面时使用：node scripts/extract-templates.js <python-app.py 路径>
// Python 版已移至 fantasycat6/gmzz 的 gmzz-python 分支，请先检出该分支或提供外部路径。
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const src = process.argv[2];
if (!src) {
  console.error('用法: node scripts/extract-templates.js <python-app.py 路径>');
  process.exit(1);
}
const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(src, 'utf8');

function between(fnName, returnMark) {
  const startMarker = `def ${fnName}():`;
  const start = code.indexOf(startMarker);
  if (start < 0) throw new Error(`未找到函数 ${fnName}`);
  const ret = code.indexOf(`return ${returnMark}`, start);
  if (ret < 0) throw new Error(`未找到 ${fnName} 的 return`);
  const bodyStart = ret + `return ${returnMark}`.length;
  const end = code.indexOf(returnMark.slice(-3), bodyStart);
  if (end < 0) throw new Error(`未找到 ${fnName} 的字符串结束`);
  return code.slice(bodyStart, end);
}

function toEjs(html) {
  let out = html
    .replace(/\{%\s*for p in pathways\s*%\}/g, '<% for (const p of pathways) { %>')
    .replace(/\{%\s*for p in paths\s*%\}/g, '<% for (const p of paths) { %>')
    .replace(/\{%\s*for s in p\.序列\s*%\}/g, "<% for (const [si, s] of p['序列'].entries()) { %>")
    .replace(/\{\{\s*loop\.index0\s*\}\}/g, '<%= si %>')
    .replace(/\{%\s*if (.+?)\s*%\}/g, '<% if ($1) { %>')
    .replace(/\{%\s*endif\s*%\}/g, '<% } %>')
    .replace(/\{%\s*endfor\s*%\}/g, '<% } %>')
    .replace(/\{%\s*else\s*%\}/g, '<% } else { %>');
  // 中文属性名统一改为方括号访问
  out = out.replace(/\b(background|p|s)\.([^\s.%}<>()']+)/g, (m, obj, prop) => {
    if (/^[A-Za-z_$][\w$]*$/.test(prop)) return `${obj}.${prop}`;
    return `${obj}['${prop}']`;
  });
  out = out.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, '<%= $1 %>');
  return out;
}

const files = {
  'templates/login.html': between('login_page', "'''"),
  'templates/register.html': between('register_page', "'''"),
  'templates/user.ejs': between('user_page', "f'''")
    .replace(/\{session\.get\('username',?\s*''\)\}/g, '<%= username %>')
    .replace(/\{\{/g, '{').replace(/\}\}/g, '}'),
  'templates/download.html': between('download_md_page', '"""'),
  'templates/admin.html': between('admin_page', "'''"),
};

const webStart = code.indexOf("WEB_HTML = '''");
if (webStart < 0) throw new Error('未找到 WEB_HTML');
const bodyStart = webStart + "WEB_HTML = '''".length;
const webEnd = code.indexOf("'''", bodyStart);
files['templates/index.ejs'] = toEjs(code.slice(bodyStart, webEnd));

// 表单与登出统一走 /api/*，Node 版与 Cloudflare Pages 版共用同一份前端
for (const rel of Object.keys(files)) {
  files[rel] = files[rel]
    .replace(/action="\/login"/g, 'action="/api/login"')
    .replace(/action="\/register"/g, 'action="/api/register"')
    .replace(/action="\/user\/change-password"/g, 'action="/api/user/change-password"')
    .replace(/href="\/logout"/g, 'href="/api/logout"');
}

for (const [rel, content] of Object.entries(files)) {
  const dest = path.join(root, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content, 'utf8');
  console.log(`已生成 ${rel} (${content.length} 字符)`);
}
