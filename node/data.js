// Markdown / 打印页面生成（对应 Python 版 generate_markdown、generate_print_html、print_page）
'use strict';

const s = v => String(v ?? '');
const dateStr = () => new Date().toLocaleDateString('zh-CN').replace(/\//g, '-');
const timeStr = () => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

// 能力文本按换行拆成条目；Markdown 表格单元格内不能用换行，改用 <br> + 圆点
function abilityItems(text) {
  return String(text ?? '').split(/[\r\n]+/).map(x => x.trim()).filter(Boolean);
}
const abilityMd = text => abilityItems(text).map(x => '• ' + x).join('<br>') || '-';
const esc = v => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 世界背景拆条：与首页展示一致——句子按句号/感叹号/问号断句，重要组织按顿号拆分
function bgList(text, byComma) {
  if (!text) return [];
  const parts = byComma
    ? String(text).split('、')
    : (String(text).match(/[^。！？]+[。！？]?/g) || []);
  return parts.map(x => String(x).trim().replace(/[。！？]+$/, '')).filter(Boolean);
}
const bgMd = (text, byComma) => bgList(text, byComma).map(x => `- ${x}`).join('\n') || '-';
const bgHtml = (text, byComma) => {
  const items = bgList(text, byComma);
  return items.length
    ? '<ul class="bg-list">' + items.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'
    : '';
};

function generateMarkdown(data) {
  const bg = data['背景设定'] || {};
  const paths = data['途径'] || [];
  let md = `# 🔮 诡秘之主 - 序列途径大全

> 作者: 小泡泡 🐱  
> 更新时间: ${timeStr()}

---

## 📖 世界背景

### 🌍 世界观
${bgMd(bg['世界观'])}

### 📜 历史背景
${bgMd(bg['历史背景'])}

### 🧪 魔药体系
${bgMd(bg['魔药体系'])}

### 👥 重要组织
${bgMd(bg['重要组织'], true)}

---

## 🛤️ 序列途径汇总

> 共 **${paths.length}** 条途径

`;
  for (const p of paths) {
    md += `
### ${s(p['名称'])}
- **别名**: ${s(p['别名'])}
- **英文**: ${s(p['英文'])}
- **象征物**: ${s(p['象征物'])}
- **特点**: ${s(p['特点'])}
`;
    if (p['相关人物']) md += `- **相关人物**: ${p['相关人物']}\n`;
    md += '\n**序列能力:**\n\n| 序列 | 名称 | 能力 |\n|:---:|:---:|:---|\n';
    for (const seq of p['序列'] || []) {
      md += `| ${seq['序号']} | ${seq['名称']} | ${abilityMd(seq['能力'])} |\n`;
    }
    md += '\n---\n';
  }
  return md;
}

// 简洁打印版，供 PDF 导出使用
function generatePrintHtml(data) {
  const bg = data['背景设定'] || {};
  const paths = data['途径'] || [];
  let html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>诡秘之主 - 序列途径大全</title>
<style>
@page { size: A4; margin: 12mm; }
* { font-family: "Microsoft YaHei", "SimSun", "Arial Unicode MS", sans-serif !important; }
body { font-size: 9pt; line-height: 1.5; max-width: 190mm; margin: 0 auto; color: #000 !important; background: #fff !important; }
h1 { text-align: center; font-size: 16pt; margin-bottom: 5pt; color: #000 !important; }
.subtitle { text-align: center; color: #666 !important; margin-bottom: 10pt; font-size: 8pt; }
h2 { border-bottom: 1px solid #333; padding-bottom: 3pt; margin-top: 12pt; font-size: 12pt; color: #000 !important; }
h3 { margin-top: 8pt; color: #333 !important; font-size: 10pt; }
p { margin: 4pt 0; color: #000 !important; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0; font-size: 8pt; }
th, td { border: 1px solid #888; padding: 4pt; text-align: left; vertical-align: top; }
th { background: #eee !important; color: #000 !important; }
td { color: #000 !important; }
/* 序列 / 名称列：水平、垂直双向居中 */
th.col-seq, td.col-seq, th.col-name, td.col-name { text-align: center !important; vertical-align: middle !important; }
td.col-name { white-space: nowrap; }
.ability-list { margin: 0; padding-left: 14pt; }
.ability-list li { margin: 1pt 0; }
.bg-list { margin: 3pt 0 6pt 0; padding-left: 14pt; }
.bg-list li { margin: 1pt 0; }
.path-section { page-break-inside: avoid; margin-bottom: 8pt; }
.meta { color: #555 !important; font-size: 8pt; }
.ability-text { color: #000 !important; font-size: 8pt; }
strong { color: #000 !important; }
</style>
</head>
<body>
<h1>诡秘之主 - 序列途径大全</h1>
<p class="subtitle">作者: 小泡泡 | 更新时间: ${dateStr()}</p>

<h2>世界背景</h2>
<h3>世界观</h3>${bgHtml(bg['世界观'])}
<h3>历史背景</h3>${bgHtml(bg['历史背景'])}
<h3>魔药体系</h3>${bgHtml(bg['魔药体系'])}
<h3>重要组织</h3>${bgHtml(bg['重要组织'], true)}

<h2>序列途径 (共${paths.length}条)</h2>
`;
  for (const p of paths) {
    html += `
<div class="path-section">
<h3>${s(p['名称'])}</h3>
<p class="meta">别名: ${s(p['别名'])} | 英文: ${s(p['英文'])} | 象征物: ${s(p['象征物'])}</p>
<p><strong>特点:</strong> ${s(p['特点'])}</p>
`;
    if (p['相关人物']) html += `<p><strong>相关人物:</strong> ${p['相关人物']}</p>\n`;
    html += '    <table>\n        <tr><th class="col-seq">序列</th><th class="col-name">名称</th><th>能力</th></tr>\n';
    for (const seq of p['序列'] || []) {
      const items = abilityItems(seq['能力']);
      const abilityHtml = items.length
        ? '<ul class="ability-list">' + items.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'
        : '-';
      html += `        <tr><td class="col-seq">${seq['序号']}</td><td class="col-name">${esc(seq['名称'])}</td><td>${abilityHtml}</td></tr>\n`;
    }
    html += '    </table>\n</div>\n';
  }
  return html + '\n</body>\n</html>';
}

// 登录后可访问的精美打印页（/print）
function renderPrintPage(data) {
  const bg = data['背景设定'] || {};
  const paths = data['途径'] || [];
  const colors = ['#e3f2fd', '#f3e5f5', '#fff3e0', '#e8f5e9', '#fce4ec', '#e0f7fa', '#f9fbe7', '#efebe9', '#e8eaf6', '#fbe9e7', '#e0f2f1', '#fff8e1', '#ef9a9a', '#ce93d8', '#90caf9', '#80cbc4'];
  let html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>诡秘之主 - 序列途径大全</title>
<style>
@page { size: A4; margin: 10mm; }
* { box-sizing: border-box; }
body { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: 9pt; line-height: 1.5; color: #1a1a2e; background: #fff; padding: 20px; max-width: 210mm; margin: 0 auto; }
header { text-align: center; padding: 20px 0; border-bottom: 2px solid #4facfe; margin-bottom: 20px; }
h1 { font-size: 20pt; background: linear-gradient(90deg, #4facfe, #00f2fe); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin: 0 0 8px 0; }
.subtitle { color: #666; font-size: 9pt; }
h2 { color: #4facfe; font-size: 14pt; border-bottom: 1px solid #ddd; padding-bottom: 5px; margin: 20px 0 12px 0; }
h3 { color: #333; font-size: 11pt; margin: 12px 0 6px 0; }
p { margin: 4px 0; color: #444; }
.path-card { background: linear-gradient(135deg, #f8f9fa, #fff); border: 1px solid #e0e0e0; border-radius: 12px; padding: 15px; margin-bottom: 15px; page-break-inside: avoid; }
.path-header { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee; }
.path-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; background: linear-gradient(135deg, #4facfe, #00f2fe); color: white; }
.path-title h2 { font-size: 13pt; margin: 0; border: none; padding: 0; color: #1a1a2e; }
.english { color: #888; font-size: 8pt; font-style: italic; }
.path-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.meta-item { background: #f5f5f5; padding: 6px 10px; border-radius: 6px; font-size: 8pt; }
.meta-item .label { color: #888; }
table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 8pt; }
th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; vertical-align: top; }
th { background: linear-gradient(135deg, #4facfe, #00f2fe); color: white; font-weight: bold; }
/* 序列 / 名称列：水平、垂直双向居中 */
th.col-seq, td.col-seq, th.col-name, td.col-name { text-align: center !important; vertical-align: middle !important; }
td.col-name { white-space: nowrap; }
.ability-list { margin: 0; padding-left: 18px; }
.ability-list li { margin: 2px 0; }
.seq-high { background: #e3f2fd; }
.seq-mid { background: #f3e5f5; }
.seq-low { background: #ffebee; }
.seq-god { background: linear-gradient(135deg, #4facfe, #00f2fe); color: white; }
.print-btn { position: fixed; top: 20px; right: 20px; padding: 12px 25px; background: linear-gradient(135deg, #4facfe, #00f2fe); color: white; border: none; border-radius: 25px; font-size: 14px; cursor: pointer; box-shadow: 0 4px 15px rgba(79,172,254,0.4); z-index: 1000; }
.print-btn:hover { transform: translateY(-2px); }
.bg-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
.bg-card { background: #f8f9fa; padding: 15px; border-radius: 10px; border-left: 4px solid #4facfe; }
.bg-card h3 { color: #4facfe; margin-top: 0; }
.bg-card ul { list-style: none; margin: 6px 0 0; padding: 0; }
.bg-card li { position: relative; padding-left: 16px; margin-bottom: 6px; color: #444; font-size: 8pt; line-height: 1.6; }
.bg-card li:last-child { margin-bottom: 0; }
.bg-card li::before { content: ''; position: absolute; left: 2px; top: .62em; width: 5px; height: 5px; border-radius: 50%; background: #4facfe; }
footer { text-align: center; padding: 20px; color: #888; font-size: 8pt; border-top: 1px solid #eee; margin-top: 20px; }
@media print { .print-btn { display: none; } body { padding: 0; } .path-card { box-shadow: none; } }
</style>
</head>
<body>
<button class="print-btn" onclick="window.print()">🖨️ 打印 / 另存为PDF</button>

<header>
<h1>🔮 诡秘之主</h1>
<p class="subtitle">序列途径大全 | 作者: 小泡泡 | 更新: ${dateStr()}</p>
</header>

<h2>📖 世界背景</h2>
<div class="bg-grid">
<div class="bg-card"><h3>🌍 世界观</h3>${bgHtml(bg['世界观'])}</div>
<div class="bg-card"><h3>📜 历史背景</h3>${bgHtml(bg['历史背景'])}</div>
<div class="bg-card"><h3>🧪 魔药体系</h3>${bgHtml(bg['魔药体系'])}</div>
<div class="bg-card"><h3>👥 重要组织</h3>${bgHtml(bg['重要组织'], true)}</div>
</div>

<h2>🛤️ 序列途径 (共${paths.length}条)</h2>
`;
  paths.forEach((p, i) => {
    const color = colors[i % colors.length];
    html += `
<div class="path-card">
<div class="path-header">
<div class="path-icon">✦</div>
<div class="path-title"><h2>${s(p['名称'])}</h2><span class="english">${s(p['英文'])} · ${s(p['别名'])}</span></div>
</div>
<div class="path-meta">
<div class="meta-item"><span class="label">象征物:</span> ${s(p['象征物'])}</div>
<div class="meta-item" style="flex:2;"><span class="label">特点:</span> ${s(p['特点'])}</div>
`;
    if (p['相关人物']) html += `<div class="meta-item" style="flex:2;"><span class="label">相关人物:</span> ${p['相关人物']}</div>\n`;
    html += '</div>\n<table>\n<tr><th class="col-seq">序列</th><th class="col-name">名称</th><th>能力</th></tr>\n';
    for (const seq of p['序列'] || []) {
      const cls = seq['序号'] === 0 ? 'seq-god' : seq['序号'] >= 7 ? 'seq-high' : seq['序号'] >= 4 ? 'seq-mid' : 'seq-low';
      const items = abilityItems(seq['能力']);
      const abilityHtml = items.length
        ? '<ul class="ability-list">' + items.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'
        : '-';
      html += `<tr class="${cls}"><td class="col-seq">${seq['序号']}</td><td class="col-name">${esc(seq['名称'])}</td><td>${abilityHtml}</td></tr>\n`;
    }
    html += '</table>\n</div>\n';
  });
  html += `
<footer><p>诡秘之主 - 序列途径大全 | 基于爱潜水的乌贼《诡秘之主》设定</p></footer>
</body>
</html>`;
  return html;
}

module.exports = { generateMarkdown, generatePrintHtml, renderPrintPage };
