export default function renderIndex(locals, escapeFn, include, rethrow
) {
rethrow = rethrow || function rethrow(err, str, flnm, lineno, esc) {
  var lines = str.split('\n');
  var start = Math.max(lineno - 3, 0);
  var end = Math.min(lines.length, lineno + 3);
  var filename = esc(flnm);
  // Error context
  var context = lines.slice(start, end).map(function (line, i){
    var curr = i + start + 1;
    return (curr == lineno ? ' >> ' : '    ')
      + curr
      + '| '
      + line;
  }).join('\n');

  // Alter exception message
  err.path = filename;
  err.message = (filename || 'ejs') + ':'
    + lineno + '\n'
    + context + '\n\n'
    + err.message;

  throw err;
};
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
var __line = 1
  , __lines = "<!DOCTYPE html>\r\n<html lang=\"zh-CN\" data-theme=\"mystic\">\r\n<head>\r\n<meta charset=\"UTF-8\">\r\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\r\n<title>诡秘之主 · 序列途径大全</title>\r\n<link rel=\"stylesheet\" href=\"/assets/theme.css\">\r\n<script src=\"/assets/theme.js\"></script>\r\n<style>\r\n  .hero { text-align: center; padding: 66px 0 34px; position: relative; }\r\n  .hero .halo {\r\n    position: absolute; top: 10px; left: 50%; transform: translateX(-50%);\r\n    width: 380px; height: 260px; border-radius: 50%;\r\n    background: radial-gradient(circle, var(--accent-glow), transparent 68%);\r\n    filter: blur(30px); opacity: .55; z-index: -1; pointer-events: none;\r\n  }\r\n  .hero h1 {\r\n    font-size: clamp(2.4rem, 6vw, 4rem); font-weight: 850; letter-spacing: 4px; line-height: 1.2;\r\n    background: linear-gradient(100deg, var(--accent), var(--accent-2), var(--accent));\r\n    -webkit-background-clip: text; background-clip: text; color: transparent;\r\n  }\r\n  .hero .sub { margin-top: 12px; font-size: 1.08rem; color: var(--text-2); letter-spacing: 2px; }\r\n  .hero .author { margin-top: 8px; font-size: .9rem; color: var(--accent); opacity: .85; }\r\n  .hero .actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 28px; }\r\n\r\n  .section-head { display: flex; align-items: center; gap: 12px; margin: 48px 0 22px; }\r\n  .section-head h2 { font-size: 1.6rem; letter-spacing: 1px; }\r\n  .section-head .line { flex: 1; height: 1px; background: linear-gradient(90deg, var(--border), transparent); }\r\n  .section-head .dot { color: var(--accent); font-size: 1.2rem; }\r\n\r\n  /* 世界背景 */\r\n  .bg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }\r\n  .bg-card { padding: 22px; border-radius: var(--radius); background: var(--glass); border: 1px solid var(--border); box-shadow: 0 10px 30px var(--shadow); backdrop-filter: blur(16px); }\r\n  .bg-card h3 { display: flex; align-items: center; gap: 10px; color: var(--accent); font-size: 1.05rem; margin-bottom: 10px; }\r\n  .bg-card p { color: var(--text-2); font-size: .92rem; line-height: 1.8; }\r\n  .bg-card ul { list-style: none; margin: 6px 0 0; padding: 0; }\r\n  .bg-card li { position: relative; padding-left: 17px; margin-bottom: 10px; color: var(--text-2); font-size: .9rem; line-height: 1.75; }\r\n  .bg-card li:last-child { margin-bottom: 0; }\r\n  .bg-card li::before { content: ''; position: absolute; left: 2px; top: .72em; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); opacity: .8; box-shadow: 0 0 0 3px var(--accent-glow); }\r\n\r\n  /* 搜索 */\r\n  .toolbar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 20px; }\r\n  .toolbar .search { flex: 1; min-width: 220px; position: relative; }\r\n  .toolbar .search input { padding-left: 42px; }\r\n  .toolbar .search .ico { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-3); }\r\n  .toolbar .count { color: var(--text-3); font-size: .88rem; }\r\n\r\n  /* 途径卡片 */\r\n  .path-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 18px; align-items: start; }\r\n  .path-card { border-radius: var(--radius); overflow: hidden; background: var(--glass); border: 1px solid var(--border); box-shadow: 0 12px 34px var(--shadow); backdrop-filter: blur(16px); transition: border-color .2s, transform .2s, box-shadow .2s; }\r\n  .path-card:hover { border-color: var(--accent); transform: translateY(-3px); box-shadow: 0 18px 42px var(--shadow); }\r\n  .path-card .stripe { height: 4px; }\r\n  .path-head { display: flex; align-items: center; gap: 14px; padding: 18px 20px; cursor: pointer; user-select: none; }\r\n  .path-icon {\r\n    width: 52px; height: 52px; border-radius: 14px; flex-shrink: 0;\r\n    display: grid; place-items: center; font-size: 1.5rem; font-weight: 800; color: #fff;\r\n    text-shadow: 0 1px 4px rgba(0,0,0,.4);\r\n  }\r\n  .path-title { min-width: 0; flex: 1; }\r\n  .path-title h3 { font-size: 1.18rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\r\n  .path-title .en { font-size: .82rem; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\r\n  .path-card .chev { color: var(--text-3); transition: transform .25s; font-size: .9rem; }\r\n  .path-card.open .chev { transform: rotate(180deg); color: var(--accent); }\r\n  .path-body { display: none; padding: 0 20px 20px; border-top: 1px solid var(--line); }\r\n  .path-card.open .path-body { display: block; animation: fade-up .28s ease; }\r\n  .meta-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 16px 0; }\r\n  .meta-item { background: var(--surface); border: 1px solid var(--line); border-radius: 11px; padding: 10px 12px; }\r\n  .meta-item .l { font-size: .72rem; color: var(--text-3); margin-bottom: 3px; }\r\n  .meta-item .v { font-size: .88rem; color: var(--text); }\r\n\r\n  .seq-label { font-size: .86rem; color: var(--accent); font-weight: 700; margin: 14px 0 10px; }\r\n  .seq-flow { display: flex; flex-wrap: wrap; gap: 7px; }\r\n  .seq-chip {\r\n    padding: 7px 11px; border-radius: 10px; background: var(--surface); border: 1px solid var(--border);\r\n    cursor: pointer; font-size: .8rem; color: var(--text-2); transition: all .16s; text-align: center; min-width: 68px;\r\n  }\r\n  .seq-chip:hover, .seq-chip.active { border-color: var(--accent); color: var(--accent); transform: translateY(-2px); }\r\n  .seq-chip.match { border-color: var(--accent); color: var(--accent-ink); background: linear-gradient(135deg, var(--accent), var(--accent-2)); font-weight: 700; box-shadow: 0 0 0 2px var(--accent-glow); }\r\n  .path-card.hit-path { border-color: var(--accent); }\r\n  .seq-chip.god { background: linear-gradient(135deg, var(--accent-2), var(--accent)); color: var(--accent-ink); border-color: transparent; font-weight: 700; }\r\n  .seq-chip .n { display: block; font-size: .66rem; opacity: .8; }\r\n  .seq-detail { display: none; margin-top: 14px; padding: 16px; border-radius: 12px; background: var(--surface); border: 1px solid var(--line); }\r\n  .seq-detail.show { display: block; animation: fade-up .25s ease; }\r\n  .seq-detail h4 { color: var(--accent); font-size: 1rem; margin-bottom: 12px; }\r\n  .detail-block { margin-top: 12px; }\r\n  .detail-block:first-of-type { margin-top: 0; }\r\n  .detail-block .k { font-size: .8rem; color: var(--accent); font-weight: 700; margin-bottom: 3px; }\r\n  .detail-block .v { font-size: .86rem; color: var(--text-2); line-height: 1.75; white-space: pre-line; }\r\n  .empty { text-align: center; padding: 50px; color: var(--text-3); grid-column: 1 / -1; }\r\n  footer { text-align: center; padding: 48px 20px 40px; color: var(--text-3); font-size: .86rem; border-top: 1px solid var(--line); margin-top: 60px; }\r\n</style>\r\n</head>\r\n<body>\r\n\r\n<header class=\"topbar\">\r\n  <a href=\"/\" class=\"brand\"><span class=\"mark\">✦</span><span>诡秘之主</span></a>\r\n  <nav class=\"topnav\">\r\n    <a href=\"#top\" class=\"active\">首页</a>\r\n    <a href=\"#background\">世界背景</a>\r\n    <a href=\"#pathways\">途径图鉴</a>\r\n    <a href=\"/download/md\" target=\"_blank\">下载资源</a>\r\n  </nav>\r\n  <div class=\"spacer\"></div>\r\n  <div class=\"user-menu\" id=\"userNav\">\r\n    <a href=\"/login\" class=\"btn sm\">登录</a>\r\n  </div>\r\n</header>\r\n\r\n<div class=\"container\" id=\"top\">\r\n  <section class=\"hero\">\r\n    <div class=\"halo\"></div>\r\n    <h1>🔮 诡秘之主</h1>\r\n    <p class=\"sub\">Lord of the Mysteries · 序列途径大全</p>\r\n    <p class=\"author\">by 小泡泡 🐱</p>\r\n    <div class=\"actions\">\r\n      <a href=\"/api/download/md-file\" class=\"btn primary\">📥 下载 Markdown</a>\r\n      <a href=\"/print\" target=\"_blank\" class=\"btn\">🖨️ 打印版</a>\r\n      <a href=\"/download/pdf\" target=\"_blank\" class=\"btn ghost\" id=\"pdfBtn\" onclick=\"return openPdf(event)\">📄 PDF 文档</a>\r\n    </div>\r\n  </section>\r\n\r\n  <section id=\"background\">\r\n    <div class=\"section-head\"><span class=\"dot\">◆</span><h2>世界背景</h2><span class=\"line\"></span></div>\r\n    <%\r\n    // 将整段文字拆成条目：句子按句号/感叹号/问号断句，组织列表按顿号拆分\r\n    function bgList(text, byComma) {\r\n      if (!text) return [];\r\n      var parts = byComma\r\n        ? String(text).split('、')\r\n        : (String(text).match(/[^。！？]+[。！？]?/g) || []);\r\n      return parts.map(function (s) {\r\n        return String(s).trim().replace(/[。！？]+$/, '');\r\n      }).filter(Boolean);\r\n    }\r\n    %>\r\n    <div class=\"bg-grid\">\r\n      <div class=\"bg-card fade-up\"><h3>🌍 世界观</h3><ul><% bgList(background['世界观']).forEach(function (line) { %><li><%= line %></li><% }); %></ul></div>\r\n      <div class=\"bg-card fade-up\"><h3>📜 历史背景</h3><ul><% bgList(background['历史背景']).forEach(function (line) { %><li><%= line %></li><% }); %></ul></div>\r\n      <div class=\"bg-card fade-up\"><h3>🧪 魔药体系</h3><ul><% bgList(background['魔药体系']).forEach(function (line) { %><li><%= line %></li><% }); %></ul></div>\r\n      <div class=\"bg-card fade-up\"><h3>👥 重要组织</h3><ul><% bgList(background['重要组织'], true).forEach(function (line) { %><li><%= line %></li><% }); %></ul></div>\r\n    </div>\r\n  </section>\r\n\r\n  <section id=\"pathways\">\r\n    <div class=\"section-head\"><span class=\"dot\">◆</span><h2>途径图鉴</h2><span class=\"line\"></span></div>\r\n    <div class=\"toolbar\">\r\n      <div class=\"search\">\r\n        <span class=\"ico\">🔍</span>\r\n        <input type=\"text\" id=\"searchInput\" class=\"input\" placeholder=\"搜索途径名称 / 英文名 / 别名 / 序列名称……\">\r\n      </div>\r\n      <span class=\"count\" id=\"pathCount\">共 <%= paths.length %> 条途径</span>\r\n    </div>\r\n    <div class=\"path-grid\" id=\"pathGrid\">\r\n      <% for (const p of paths) { %>\r\n      <article class=\"path-card\" id=\"path-<%= p['名称'] %>\" data-key=\"<%= (p['名称'] + ' ' + p['英文'] + ' ' + p['别名']).toLowerCase() %>\">\r\n        <div class=\"stripe\" style=\"background: linear-gradient(90deg, <%= p['颜色'] %>, transparent);\"></div>\r\n        <div class=\"path-head\" onclick=\"togglePath(this)\">\r\n          <div class=\"path-icon\" style=\"background: linear-gradient(135deg, <%= p['颜色'] %>, <%= p['颜色'] %>aa);\"><%= p['名称'].charAt(0) %></div>\r\n          <div class=\"path-title\">\r\n            <h3><%= p['名称'] %></h3>\r\n            <div class=\"en\"><%= p['英文'] %> · <%= p['别名'] %></div>\r\n          </div>\r\n          <span class=\"badge accent\"><%= p['序列'].length %> 序列</span>\r\n          <span class=\"chev\">▼</span>\r\n        </div>\r\n        <div class=\"path-body\">\r\n          <div class=\"meta-row\">\r\n            <% if (p['神话生物形态']) { %><div class=\"meta-item\"><div class=\"l\">🐉 神话生物形态</div><div class=\"v\"><%= p['神话生物形态'] %></div></div><% } %>\r\n            <div class=\"meta-item\"><div class=\"l\">象征物</div><div class=\"v\"><%= p['象征物'] %></div></div>\r\n            <% if (p['特点']) { %><div class=\"meta-item\"><div class=\"l\">特点</div><div class=\"v\"><%= p['特点'] %></div></div><% } %>\r\n            <% if (p['相关人物']) { %><div class=\"meta-item\"><div class=\"l\">相关人物</div><div class=\"v\"><%= p['相关人物'] %></div></div><% } %>\r\n          </div>\r\n          <div class=\"seq-label\">序列递进（序列 9 → 序列 0）</div>\r\n          <div class=\"seq-flow\">\r\n            <% for (const [si, s] of p['序列'].entries()) { %>\r\n            <div class=\"seq-chip <% if (s['序号'] == 0) { %>god<% } %>\" data-index=\"<%= si %>\" data-key=\"<%= (s['名称'] + ' 序列' + s['序号']).toLowerCase() %>\" onclick=\"toggleSeq(this)\">\r\n              <span class=\"n\">序列<%= s['序号'] %></span><%= s['名称'] %>\r\n            </div>\r\n            <% } %>\r\n          </div>\r\n          <div class=\"seq-details\">\r\n            <% for (const [si, s] of p['序列'].entries()) { %>\r\n            <div class=\"seq-detail\" data-index=\"<%= si %>\">\r\n              <h4>📋 <%= s['名称'] %> · 序列<%= s['序号'] %></h4>\r\n              <% if (s['能力']) { %><div class=\"detail-block\"><div class=\"k\">💫 能力</div><div class=\"v\"><%= s['能力'] %></div></div><% } %>\r\n              <% if (s['主材料']) { %><div class=\"detail-block\"><div class=\"k\">🧪 主材料</div><div class=\"v\"><%= s['主材料'] %></div></div><% } %>\r\n              <% if (s['辅助材料']) { %><div class=\"detail-block\"><div class=\"k\">🧬 辅助材料</div><div class=\"v\"><%= s['辅助材料'] %></div></div><% } %>\r\n              <% if (s['魔药外观']) { %><div class=\"detail-block\"><div class=\"k\">🔮 魔药外观</div><div class=\"v\"><%= s['魔药外观'] %></div></div><% } %>\r\n              <% if (s['晋升仪式']) { %><div class=\"detail-block\"><div class=\"k\">🎭 晋升仪式</div><div class=\"v\"><%= s['晋升仪式'] %></div></div><% } %>\r\n              <% if (s['扮演守则']) { %><div class=\"detail-block\"><div class=\"k\">📜 扮演守则</div><div class=\"v\"><%= s['扮演守则'] %></div></div><% } %>\r\n              <% if (s['非凡特性外观']) { %><div class=\"detail-block\"><div class=\"k\">✨ 非凡特性外观</div><div class=\"v\"><%= s['非凡特性外观'] %></div></div><% } %>\r\n            </div>\r\n            <% } %>\r\n          </div>\r\n        </div>\r\n      </article>\r\n      <% } %>\r\n    </div>\r\n  </section>\r\n\r\n  <footer>\r\n    <p>© 2024 诡秘之主序列大全 · 作者：小泡泡 🐱</p>\r\n    <p>基于爱潜水的乌贼《诡秘之主》设定 · 数据仅供爱好者学习交流</p>\r\n  </footer>\r\n</div>\r\n\r\n<button class=\"to-top\" id=\"toTop\" title=\"回到顶部\">↑</button>\r\n<div class=\"toast\" id=\"toast\"></div>\r\n\r\n<script>\r\n  function showToast(msg) {\r\n    var t = document.getElementById('toast');\r\n    t.textContent = msg; t.classList.add('show');\r\n    setTimeout(function () { t.classList.remove('show'); }, 2600);\r\n  }\r\n  function togglePath(head) {\r\n    var card = head.closest('.path-card');\r\n    card.classList.toggle('open');\r\n  }\r\n  function toggleSeq(chip) {\r\n    var card = chip.closest('.path-card');\r\n    var idx = chip.getAttribute('data-index');\r\n    card.querySelectorAll('.seq-chip').forEach(function (c) { c.classList.remove('active'); });\r\n    var detail = card.querySelector('.seq-detail[data-index=\"' + idx + '\"]');\r\n    var wasOpen = detail && detail.classList.contains('show');\r\n    card.querySelectorAll('.seq-detail').forEach(function (d) { d.classList.remove('show'); });\r\n    if (!wasOpen && detail) { chip.classList.add('active'); detail.classList.add('show'); }\r\n  }\r\n  document.getElementById('searchInput').addEventListener('input', function (e) {\r\n    var q = e.target.value.trim().toLowerCase();\r\n    var cards = document.querySelectorAll('.path-card');\r\n    var visible = 0, seqHits = 0;\r\n    cards.forEach(function (c) {\r\n      // 清理上一次搜索的临时状态\r\n      c.classList.remove('hit-path', 'open');\r\n      c.querySelectorAll('.seq-chip').forEach(function (chip) { chip.classList.remove('match'); });\r\n      c.querySelectorAll('.seq-detail').forEach(function (d) { d.classList.remove('show'); });\r\n\r\n      var pathHit = !!q && c.getAttribute('data-key').indexOf(q) >= 0;\r\n      var matchedChips = [];\r\n      if (q) {\r\n        c.querySelectorAll('.seq-chip').forEach(function (chip) {\r\n          if (chip.getAttribute('data-key').indexOf(q) >= 0) matchedChips.push(chip);\r\n        });\r\n      }\r\n      var hit = !q || pathHit || matchedChips.length > 0;\r\n      c.classList.toggle('hidden', !hit);\r\n      if (!hit) return;\r\n\r\n      visible++;\r\n      if (q && pathHit) c.classList.add('hit-path');\r\n      // 序列命中：展开卡片并高亮命中的序列，自动显示第一个命中序列的详情\r\n      if (matchedChips.length) {\r\n        c.classList.add('open');\r\n        matchedChips.forEach(function (chip) { chip.classList.add('match'); });\r\n        var first = matchedChips[0];\r\n        var idx = first.getAttribute('data-index');\r\n        first.classList.add('active');\r\n        var detail = c.querySelector('.seq-detail[data-index=\"' + idx + '\"]');\r\n        if (detail) detail.classList.add('show');\r\n        seqHits += matchedChips.length;\r\n      }\r\n    });\r\n    var label = '显示 ' + visible + ' / ' + cards.length + ' 条途径';\r\n    if (q && seqHits) label += ' · 命中 ' + seqHits + ' 个序列';\r\n    document.getElementById('pathCount').textContent = label;\r\n  });\r\n\r\n  window.addEventListener('scroll', function () {\r\n    document.getElementById('toTop').classList.toggle('show', window.scrollY > 500);\r\n  });\r\n  document.getElementById('toTop').addEventListener('click', function () {\r\n    window.scrollTo({ top: 0, behavior: 'smooth' });\r\n  });\r\n\r\n  // 用户菜单\r\n  function renderUserNav(d) {\r\n    var nav = document.getElementById('userNav');\r\n    if (d && d.logged_in) {\r\n      nav.innerHTML =\r\n        '<div class=\"user-menu\"><button><span class=\"avatar\">' + (d.username || '?').charAt(0).toUpperCase() + '</span>' + d.username + ' ▾</button>' +\r\n        '<div class=\"dropdown\" id=\"userDropdown\">' +\r\n        '<a href=\"/user\">👤 用户中心</a>' +\r\n        (d.role === 'admin' ? '<a href=\"/admin\">⚙️ 管理后台</a>' : '') +\r\n        '<a href=\"/\">🏠 返回网站</a>' +\r\n        '<div class=\"sep\"></div>' +\r\n        '<a href=\"/api/logout\">🚪 退出登录</a></div></div>';\r\n      nav.querySelector('button').addEventListener('click', function (e) {\r\n        e.stopPropagation();\r\n        document.getElementById('userDropdown').classList.toggle('show');\r\n      });\r\n      document.addEventListener('click', function (e) {\r\n        var dd = document.getElementById('userDropdown');\r\n        if (dd && !dd.contains(e.target)) dd.classList.remove('show');\r\n      });\r\n    }\r\n  }\r\n  var loginState = null;\r\n  fetch('/api/user/status').then(function (r) { return r.json(); }).then(function (d) {\r\n    loginState = d;\r\n    renderUserNav(d);\r\n  }).catch(function () {});\r\n\r\n  // PDF 需登录后访问：未登录则提示并跳转登录页\r\n  function openPdf(e) {\r\n    e.preventDefault();\r\n    var url = e.currentTarget.href;\r\n    function proceed() {\r\n      if (loginState && loginState.logged_in) {\r\n        window.open(url, '_blank');\r\n      } else {\r\n        showToast('请先登录后再下载 PDF 文档');\r\n        setTimeout(function () { location.href = '/login'; }, 900);\r\n      }\r\n    }\r\n    if (loginState === null) {\r\n      fetch('/api/user/status').then(function (r) { return r.json(); }).then(function (d) {\r\n        loginState = d; renderUserNav(d); proceed();\r\n      }).catch(proceed);\r\n    } else {\r\n      proceed();\r\n    }\r\n    return false;\r\n  }\r\n\r\n  // hash 定位\r\n  function applyHash() {\r\n    var hash = decodeURIComponent(window.location.hash.slice(1));\r\n    if (!hash) return;\r\n    var el = document.getElementById(hash) || document.getElementById('path-' + hash);\r\n    if (el) {\r\n      var card = el.classList.contains('path-card') ? el : null;\r\n      if (card && !card.classList.contains('open')) card.querySelector('.path-head').click();\r\n      setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);\r\n    }\r\n  }\r\n  window.addEventListener('hashchange', applyHash);\r\n  setTimeout(applyHash, 120);\r\n</script>\r\n</body>\r\n</html>\r\n"
  , __filename = "index.ejs";
try {
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  var __locals = (locals || {}),
paths = __locals.paths,
  background = __locals.background,
  pathways = __locals.pathways;
    ; __append("<!DOCTYPE html>\r\n<html lang=\"zh-CN\" data-theme=\"mystic\">\r\n<head>\r\n<meta charset=\"UTF-8\">\r\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\r\n<title>诡秘之主 · 序列途径大全</title>\r\n<link rel=\"stylesheet\" href=\"/assets/theme.css\">\r\n<script src=\"/assets/theme.js\"></script>\r\n<style>\r\n  .hero { text-align: center; padding: 66px 0 34px; position: relative; }\r\n  .hero .halo {\r\n    position: absolute; top: 10px; left: 50%; transform: translateX(-50%);\r\n    width: 380px; height: 260px; border-radius: 50%;\r\n    background: radial-gradient(circle, var(--accent-glow), transparent 68%);\r\n    filter: blur(30px); opacity: .55; z-index: -1; pointer-events: none;\r\n  }\r\n  .hero h1 {\r\n    font-size: clamp(2.4rem, 6vw, 4rem); font-weight: 850; letter-spacing: 4px; line-height: 1.2;\r\n    background: linear-gradient(100deg, var(--accent), var(--accent-2), var(--accent));\r\n    -webkit-background-clip: text; background-clip: text; color: transparent;\r\n  }\r\n  .hero .sub { margin-top: 12px; font-size: 1.08rem; color: var(--text-2); letter-spacing: 2px; }\r\n  .hero .author { margin-top: 8px; font-size: .9rem; color: var(--accent); opacity: .85; }\r\n  .hero .actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 28px; }\r\n\r\n  .section-head { display: flex; align-items: center; gap: 12px; margin: 48px 0 22px; }\r\n  .section-head h2 { font-size: 1.6rem; letter-spacing: 1px; }\r\n  .section-head .line { flex: 1; height: 1px; background: linear-gradient(90deg, var(--border), transparent); }\r\n  .section-head .dot { color: var(--accent); font-size: 1.2rem; }\r\n\r\n  /* 世界背景 */\r\n  .bg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }\r\n  .bg-card { padding: 22px; border-radius: var(--radius); background: var(--glass); border: 1px solid var(--border); box-shadow: 0 10px 30px var(--shadow); backdrop-filter: blur(16px); }\r\n  .bg-card h3 { display: flex; align-items: center; gap: 10px; color: var(--accent); font-size: 1.05rem; margin-bottom: 10px; }\r\n  .bg-card p { color: var(--text-2); font-size: .92rem; line-height: 1.8; }\r\n  .bg-card ul { list-style: none; margin: 6px 0 0; padding: 0; }\r\n  .bg-card li { position: relative; padding-left: 17px; margin-bottom: 10px; color: var(--text-2); font-size: .9rem; line-height: 1.75; }\r\n  .bg-card li:last-child { margin-bottom: 0; }\r\n  .bg-card li::before { content: ''; position: absolute; left: 2px; top: .72em; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); opacity: .8; box-shadow: 0 0 0 3px var(--accent-glow); }\r\n\r\n  /* 搜索 */\r\n  .toolbar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 20px; }\r\n  .toolbar .search { flex: 1; min-width: 220px; position: relative; }\r\n  .toolbar .search input { padding-left: 42px; }\r\n  .toolbar .search .ico { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-3); }\r\n  .toolbar .count { color: var(--text-3); font-size: .88rem; }\r\n\r\n  /* 途径卡片 */\r\n  .path-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 18px; align-items: start; }\r\n  .path-card { border-radius: var(--radius); overflow: hidden; background: var(--glass); border: 1px solid var(--border); box-shadow: 0 12px 34px var(--shadow); backdrop-filter: blur(16px); transition: border-color .2s, transform .2s, box-shadow .2s; }\r\n  .path-card:hover { border-color: var(--accent); transform: translateY(-3px); box-shadow: 0 18px 42px var(--shadow); }\r\n  .path-card .stripe { height: 4px; }\r\n  .path-head { display: flex; align-items: center; gap: 14px; padding: 18px 20px; cursor: pointer; user-select: none; }\r\n  .path-icon {\r\n    width: 52px; height: 52px; border-radius: 14px; flex-shrink: 0;\r\n    display: grid; place-items: center; font-size: 1.5rem; font-weight: 800; color: #fff;\r\n    text-shadow: 0 1px 4px rgba(0,0,0,.4);\r\n  }\r\n  .path-title { min-width: 0; flex: 1; }\r\n  .path-title h3 { font-size: 1.18rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\r\n  .path-title .en { font-size: .82rem; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\r\n  .path-card .chev { color: var(--text-3); transition: transform .25s; font-size: .9rem; }\r\n  .path-card.open .chev { transform: rotate(180deg); color: var(--accent); }\r\n  .path-body { display: none; padding: 0 20px 20px; border-top: 1px solid var(--line); }\r\n  .path-card.open .path-body { display: block; animation: fade-up .28s ease; }\r\n  .meta-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 16px 0; }\r\n  .meta-item { background: var(--surface); border: 1px solid var(--line); border-radius: 11px; padding: 10px 12px; }\r\n  .meta-item .l { font-size: .72rem; color: var(--text-3); margin-bottom: 3px; }\r\n  .meta-item .v { font-size: .88rem; color: var(--text); }\r\n\r\n  .seq-label { font-size: .86rem; color: var(--accent); font-weight: 700; margin: 14px 0 10px; }\r\n  .seq-flow { display: flex; flex-wrap: wrap; gap: 7px; }\r\n  .seq-chip {\r\n    padding: 7px 11px; border-radius: 10px; background: var(--surface); border: 1px solid var(--border);\r\n    cursor: pointer; font-size: .8rem; color: var(--text-2); transition: all .16s; text-align: center; min-width: 68px;\r\n  }\r\n  .seq-chip:hover, .seq-chip.active { border-color: var(--accent); color: var(--accent); transform: translateY(-2px); }\r\n  .seq-chip.match { border-color: var(--accent); color: var(--accent-ink); background: linear-gradient(135deg, var(--accent), var(--accent-2)); font-weight: 700; box-shadow: 0 0 0 2px var(--accent-glow); }\r\n  .path-card.hit-path { border-color: var(--accent); }\r\n  .seq-chip.god { background: linear-gradient(135deg, var(--accent-2), var(--accent)); color: var(--accent-ink); border-color: transparent; font-weight: 700; }\r\n  .seq-chip .n { display: block; font-size: .66rem; opacity: .8; }\r\n  .seq-detail { display: none; margin-top: 14px; padding: 16px; border-radius: 12px; background: var(--surface); border: 1px solid var(--line); }\r\n  .seq-detail.show { display: block; animation: fade-up .25s ease; }\r\n  .seq-detail h4 { color: var(--accent); font-size: 1rem; margin-bottom: 12px; }\r\n  .detail-block { margin-top: 12px; }\r\n  .detail-block:first-of-type { margin-top: 0; }\r\n  .detail-block .k { font-size: .8rem; color: var(--accent); font-weight: 700; margin-bottom: 3px; }\r\n  .detail-block .v { font-size: .86rem; color: var(--text-2); line-height: 1.75; white-space: pre-line; }\r\n  .empty { text-align: center; padding: 50px; color: var(--text-3); grid-column: 1 / -1; }\r\n  footer { text-align: center; padding: 48px 20px 40px; color: var(--text-3); font-size: .86rem; border-top: 1px solid var(--line); margin-top: 60px; }\r\n</style>\r\n</head>\r\n<body>\r\n\r\n<header class=\"topbar\">\r\n  <a href=\"/\" class=\"brand\"><span class=\"mark\">✦</span><span>诡秘之主</span></a>\r\n  <nav class=\"topnav\">\r\n    <a href=\"#top\" class=\"active\">首页</a>\r\n    <a href=\"#background\">世界背景</a>\r\n    <a href=\"#pathways\">途径图鉴</a>\r\n    <a href=\"/download/md\" target=\"_blank\">下载资源</a>\r\n  </nav>\r\n  <div class=\"spacer\"></div>\r\n  <div class=\"user-menu\" id=\"userNav\">\r\n    <a href=\"/login\" class=\"btn sm\">登录</a>\r\n  </div>\r\n</header>\r\n\r\n<div class=\"container\" id=\"top\">\r\n  <section class=\"hero\">\r\n    <div class=\"halo\"></div>\r\n    <h1>🔮 诡秘之主</h1>\r\n    <p class=\"sub\">Lord of the Mysteries · 序列途径大全</p>\r\n    <p class=\"author\">by 小泡泡 🐱</p>\r\n    <div class=\"actions\">\r\n      <a href=\"/api/download/md-file\" class=\"btn primary\">📥 下载 Markdown</a>\r\n      <a href=\"/print\" target=\"_blank\" class=\"btn\">🖨️ 打印版</a>\r\n      <a href=\"/download/pdf\" target=\"_blank\" class=\"btn ghost\" id=\"pdfBtn\" onclick=\"return openPdf(event)\">📄 PDF 文档</a>\r\n    </div>\r\n  </section>\r\n\r\n  <section id=\"background\">\r\n    <div class=\"section-head\"><span class=\"dot\">◆</span><h2>世界背景</h2><span class=\"line\"></span></div>\r\n    ")
    ; __line = 124
    ; 
    // 将整段文字拆成条目：句子按句号/感叹号/问号断句，组织列表按顿号拆分
    function bgList(text, byComma) {
      if (!text) return [];
      var parts = byComma
        ? String(text).split('、')
        : (String(text).match(/[^。！？]+[。！？]?/g) || []);
      return parts.map(function (s) {
        return String(s).trim().replace(/[。！？]+$/, '');
      }).filter(Boolean);
    }
    
    ; __line = 135
    ; __append("\r\n    <div class=\"bg-grid\">\r\n      <div class=\"bg-card fade-up\"><h3>🌍 世界观</h3><ul>")
    ; __line = 137
    ;  bgList(background['世界观']).forEach(function (line) { 
    ; __append("<li>")
    ; __append(escapeFn( line ))
    ; __append("</li>")
    ;  }); 
    ; __append("</ul></div>\r\n      <div class=\"bg-card fade-up\"><h3>📜 历史背景</h3><ul>")
    ; __line = 138
    ;  bgList(background['历史背景']).forEach(function (line) { 
    ; __append("<li>")
    ; __append(escapeFn( line ))
    ; __append("</li>")
    ;  }); 
    ; __append("</ul></div>\r\n      <div class=\"bg-card fade-up\"><h3>🧪 魔药体系</h3><ul>")
    ; __line = 139
    ;  bgList(background['魔药体系']).forEach(function (line) { 
    ; __append("<li>")
    ; __append(escapeFn( line ))
    ; __append("</li>")
    ;  }); 
    ; __append("</ul></div>\r\n      <div class=\"bg-card fade-up\"><h3>👥 重要组织</h3><ul>")
    ; __line = 140
    ;  bgList(background['重要组织'], true).forEach(function (line) { 
    ; __append("<li>")
    ; __append(escapeFn( line ))
    ; __append("</li>")
    ;  }); 
    ; __append("</ul></div>\r\n    </div>\r\n  </section>\r\n\r\n  <section id=\"pathways\">\r\n    <div class=\"section-head\"><span class=\"dot\">◆</span><h2>途径图鉴</h2><span class=\"line\"></span></div>\r\n    <div class=\"toolbar\">\r\n      <div class=\"search\">\r\n        <span class=\"ico\">🔍</span>\r\n        <input type=\"text\" id=\"searchInput\" class=\"input\" placeholder=\"搜索途径名称 / 英文名 / 别名 / 序列名称……\">\r\n      </div>\r\n      <span class=\"count\" id=\"pathCount\">共 ")
    ; __line = 151
    ; __append(escapeFn( paths.length ))
    ; __append(" 条途径</span>\r\n    </div>\r\n    <div class=\"path-grid\" id=\"pathGrid\">\r\n      ")
    ; __line = 154
    ;  for (const p of paths) { 
    ; __append("\r\n      <article class=\"path-card\" id=\"path-")
    ; __line = 155
    ; __append(escapeFn( p['名称'] ))
    ; __append("\" data-key=\"")
    ; __append(escapeFn( (p['名称'] + ' ' + p['英文'] + ' ' + p['别名']).toLowerCase() ))
    ; __append("\">\r\n        <div class=\"stripe\" style=\"background: linear-gradient(90deg, ")
    ; __line = 156
    ; __append(escapeFn( p['颜色'] ))
    ; __append(", transparent);\"></div>\r\n        <div class=\"path-head\" onclick=\"togglePath(this)\">\r\n          <div class=\"path-icon\" style=\"background: linear-gradient(135deg, ")
    ; __line = 158
    ; __append(escapeFn( p['颜色'] ))
    ; __append(", ")
    ; __append(escapeFn( p['颜色'] ))
    ; __append("aa);\">")
    ; __append(escapeFn( p['名称'].charAt(0) ))
    ; __append("</div>\r\n          <div class=\"path-title\">\r\n            <h3>")
    ; __line = 160
    ; __append(escapeFn( p['名称'] ))
    ; __append("</h3>\r\n            <div class=\"en\">")
    ; __line = 161
    ; __append(escapeFn( p['英文'] ))
    ; __append(" · ")
    ; __append(escapeFn( p['别名'] ))
    ; __append("</div>\r\n          </div>\r\n          <span class=\"badge accent\">")
    ; __line = 163
    ; __append(escapeFn( p['序列'].length ))
    ; __append(" 序列</span>\r\n          <span class=\"chev\">▼</span>\r\n        </div>\r\n        <div class=\"path-body\">\r\n          <div class=\"meta-row\">\r\n            ")
    ; __line = 168
    ;  if (p['神话生物形态']) { 
    ; __append("<div class=\"meta-item\"><div class=\"l\">🐉 神话生物形态</div><div class=\"v\">")
    ; __append(escapeFn( p['神话生物形态'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n            <div class=\"meta-item\"><div class=\"l\">象征物</div><div class=\"v\">")
    ; __line = 169
    ; __append(escapeFn( p['象征物'] ))
    ; __append("</div></div>\r\n            ")
    ; __line = 170
    ;  if (p['特点']) { 
    ; __append("<div class=\"meta-item\"><div class=\"l\">特点</div><div class=\"v\">")
    ; __append(escapeFn( p['特点'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n            ")
    ; __line = 171
    ;  if (p['相关人物']) { 
    ; __append("<div class=\"meta-item\"><div class=\"l\">相关人物</div><div class=\"v\">")
    ; __append(escapeFn( p['相关人物'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n          </div>\r\n          <div class=\"seq-label\">序列递进（序列 9 → 序列 0）</div>\r\n          <div class=\"seq-flow\">\r\n            ")
    ; __line = 175
    ;  for (const [si, s] of p['序列'].entries()) { 
    ; __append("\r\n            <div class=\"seq-chip ")
    ; __line = 176
    ;  if (s['序号'] == 0) { 
    ; __append("god")
    ;  } 
    ; __append("\" data-index=\"")
    ; __append(escapeFn( si ))
    ; __append("\" data-key=\"")
    ; __append(escapeFn( (s['名称'] + ' 序列' + s['序号']).toLowerCase() ))
    ; __append("\" onclick=\"toggleSeq(this)\">\r\n              <span class=\"n\">序列")
    ; __line = 177
    ; __append(escapeFn( s['序号'] ))
    ; __append("</span>")
    ; __append(escapeFn( s['名称'] ))
    ; __append("\r\n            </div>\r\n            ")
    ; __line = 179
    ;  } 
    ; __append("\r\n          </div>\r\n          <div class=\"seq-details\">\r\n            ")
    ; __line = 182
    ;  for (const [si, s] of p['序列'].entries()) { 
    ; __append("\r\n            <div class=\"seq-detail\" data-index=\"")
    ; __line = 183
    ; __append(escapeFn( si ))
    ; __append("\">\r\n              <h4>📋 ")
    ; __line = 184
    ; __append(escapeFn( s['名称'] ))
    ; __append(" · 序列")
    ; __append(escapeFn( s['序号'] ))
    ; __append("</h4>\r\n              ")
    ; __line = 185
    ;  if (s['能力']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">💫 能力</div><div class=\"v\">")
    ; __append(escapeFn( s['能力'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n              ")
    ; __line = 186
    ;  if (s['主材料']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">🧪 主材料</div><div class=\"v\">")
    ; __append(escapeFn( s['主材料'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n              ")
    ; __line = 187
    ;  if (s['辅助材料']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">🧬 辅助材料</div><div class=\"v\">")
    ; __append(escapeFn( s['辅助材料'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n              ")
    ; __line = 188
    ;  if (s['魔药外观']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">🔮 魔药外观</div><div class=\"v\">")
    ; __append(escapeFn( s['魔药外观'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n              ")
    ; __line = 189
    ;  if (s['晋升仪式']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">🎭 晋升仪式</div><div class=\"v\">")
    ; __append(escapeFn( s['晋升仪式'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n              ")
    ; __line = 190
    ;  if (s['扮演守则']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">📜 扮演守则</div><div class=\"v\">")
    ; __append(escapeFn( s['扮演守则'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n              ")
    ; __line = 191
    ;  if (s['非凡特性外观']) { 
    ; __append("<div class=\"detail-block\"><div class=\"k\">✨ 非凡特性外观</div><div class=\"v\">")
    ; __append(escapeFn( s['非凡特性外观'] ))
    ; __append("</div></div>")
    ;  } 
    ; __append("\r\n            </div>\r\n            ")
    ; __line = 193
    ;  } 
    ; __append("\r\n          </div>\r\n        </div>\r\n      </article>\r\n      ")
    ; __line = 197
    ;  } 
    ; __append("\r\n    </div>\r\n  </section>\r\n\r\n  <footer>\r\n    <p>© 2024 诡秘之主序列大全 · 作者：小泡泡 🐱</p>\r\n    <p>基于爱潜水的乌贼《诡秘之主》设定 · 数据仅供爱好者学习交流</p>\r\n  </footer>\r\n</div>\r\n\r\n<button class=\"to-top\" id=\"toTop\" title=\"回到顶部\">↑</button>\r\n<div class=\"toast\" id=\"toast\"></div>\r\n\r\n<script>\r\n  function showToast(msg) {\r\n    var t = document.getElementById('toast');\r\n    t.textContent = msg; t.classList.add('show');\r\n    setTimeout(function () { t.classList.remove('show'); }, 2600);\r\n  }\r\n  function togglePath(head) {\r\n    var card = head.closest('.path-card');\r\n    card.classList.toggle('open');\r\n  }\r\n  function toggleSeq(chip) {\r\n    var card = chip.closest('.path-card');\r\n    var idx = chip.getAttribute('data-index');\r\n    card.querySelectorAll('.seq-chip').forEach(function (c) { c.classList.remove('active'); });\r\n    var detail = card.querySelector('.seq-detail[data-index=\"' + idx + '\"]');\r\n    var wasOpen = detail && detail.classList.contains('show');\r\n    card.querySelectorAll('.seq-detail').forEach(function (d) { d.classList.remove('show'); });\r\n    if (!wasOpen && detail) { chip.classList.add('active'); detail.classList.add('show'); }\r\n  }\r\n  document.getElementById('searchInput').addEventListener('input', function (e) {\r\n    var q = e.target.value.trim().toLowerCase();\r\n    var cards = document.querySelectorAll('.path-card');\r\n    var visible = 0, seqHits = 0;\r\n    cards.forEach(function (c) {\r\n      // 清理上一次搜索的临时状态\r\n      c.classList.remove('hit-path', 'open');\r\n      c.querySelectorAll('.seq-chip').forEach(function (chip) { chip.classList.remove('match'); });\r\n      c.querySelectorAll('.seq-detail').forEach(function (d) { d.classList.remove('show'); });\r\n\r\n      var pathHit = !!q && c.getAttribute('data-key').indexOf(q) >= 0;\r\n      var matchedChips = [];\r\n      if (q) {\r\n        c.querySelectorAll('.seq-chip').forEach(function (chip) {\r\n          if (chip.getAttribute('data-key').indexOf(q) >= 0) matchedChips.push(chip);\r\n        });\r\n      }\r\n      var hit = !q || pathHit || matchedChips.length > 0;\r\n      c.classList.toggle('hidden', !hit);\r\n      if (!hit) return;\r\n\r\n      visible++;\r\n      if (q && pathHit) c.classList.add('hit-path');\r\n      // 序列命中：展开卡片并高亮命中的序列，自动显示第一个命中序列的详情\r\n      if (matchedChips.length) {\r\n        c.classList.add('open');\r\n        matchedChips.forEach(function (chip) { chip.classList.add('match'); });\r\n        var first = matchedChips[0];\r\n        var idx = first.getAttribute('data-index');\r\n        first.classList.add('active');\r\n        var detail = c.querySelector('.seq-detail[data-index=\"' + idx + '\"]');\r\n        if (detail) detail.classList.add('show');\r\n        seqHits += matchedChips.length;\r\n      }\r\n    });\r\n    var label = '显示 ' + visible + ' / ' + cards.length + ' 条途径';\r\n    if (q && seqHits) label += ' · 命中 ' + seqHits + ' 个序列';\r\n    document.getElementById('pathCount').textContent = label;\r\n  });\r\n\r\n  window.addEventListener('scroll', function () {\r\n    document.getElementById('toTop').classList.toggle('show', window.scrollY > 500);\r\n  });\r\n  document.getElementById('toTop').addEventListener('click', function () {\r\n    window.scrollTo({ top: 0, behavior: 'smooth' });\r\n  });\r\n\r\n  // 用户菜单\r\n  function renderUserNav(d) {\r\n    var nav = document.getElementById('userNav');\r\n    if (d && d.logged_in) {\r\n      nav.innerHTML =\r\n        '<div class=\"user-menu\"><button><span class=\"avatar\">' + (d.username || '?').charAt(0).toUpperCase() + '</span>' + d.username + ' ▾</button>' +\r\n        '<div class=\"dropdown\" id=\"userDropdown\">' +\r\n        '<a href=\"/user\">👤 用户中心</a>' +\r\n        (d.role === 'admin' ? '<a href=\"/admin\">⚙️ 管理后台</a>' : '') +\r\n        '<a href=\"/\">🏠 返回网站</a>' +\r\n        '<div class=\"sep\"></div>' +\r\n        '<a href=\"/api/logout\">🚪 退出登录</a></div></div>';\r\n      nav.querySelector('button').addEventListener('click', function (e) {\r\n        e.stopPropagation();\r\n        document.getElementById('userDropdown').classList.toggle('show');\r\n      });\r\n      document.addEventListener('click', function (e) {\r\n        var dd = document.getElementById('userDropdown');\r\n        if (dd && !dd.contains(e.target)) dd.classList.remove('show');\r\n      });\r\n    }\r\n  }\r\n  var loginState = null;\r\n  fetch('/api/user/status').then(function (r) { return r.json(); }).then(function (d) {\r\n    loginState = d;\r\n    renderUserNav(d);\r\n  }).catch(function () {});\r\n\r\n  // PDF 需登录后访问：未登录则提示并跳转登录页\r\n  function openPdf(e) {\r\n    e.preventDefault();\r\n    var url = e.currentTarget.href;\r\n    function proceed() {\r\n      if (loginState && loginState.logged_in) {\r\n        window.open(url, '_blank');\r\n      } else {\r\n        showToast('请先登录后再下载 PDF 文档');\r\n        setTimeout(function () { location.href = '/login'; }, 900);\r\n      }\r\n    }\r\n    if (loginState === null) {\r\n      fetch('/api/user/status').then(function (r) { return r.json(); }).then(function (d) {\r\n        loginState = d; renderUserNav(d); proceed();\r\n      }).catch(proceed);\r\n    } else {\r\n      proceed();\r\n    }\r\n    return false;\r\n  }\r\n\r\n  // hash 定位\r\n  function applyHash() {\r\n    var hash = decodeURIComponent(window.location.hash.slice(1));\r\n    if (!hash) return;\r\n    var el = document.getElementById(hash) || document.getElementById('path-' + hash);\r\n    if (el) {\r\n      var card = el.classList.contains('path-card') ? el : null;\r\n      if (card && !card.classList.contains('open')) card.querySelector('.path-head').click();\r\n      setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);\r\n    }\r\n  }\r\n  window.addEventListener('hashchange', applyHash);\r\n  setTimeout(applyHash, 120);\r\n</script>\r\n</body>\r\n</html>\r\n")
    ; __line = 342
  return __output;
} catch (e) {
  rethrow(e, __lines, __filename, __line, escapeFn);
}

//# sourceURL="index.ejs"

}
