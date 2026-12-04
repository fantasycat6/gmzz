/* ============================================================
   共享主题切换器
   - 游客：偏好存 localStorage + Cookie（服务端可读）
   - 登录用户：额外同步到数据库（POST /api/theme）
   - 暴露 window.GMZZTheme = { current, apply, set, THEMES }
   ============================================================ */
(function () {
  'use strict';

  var THEMES = [
    { id: 'mystic',    name: '秘典夜曲', desc: '深蓝紫 · 青金',        swatch: 'sw-mystic' },
    { id: 'parchment', name: '羊皮卷',   desc: '暖米色 · 古铜金（默认）', swatch: 'sw-parchment' },
    { id: 'abyss',     name: '深渊墨绿', desc: '墨绿色 · 翡翠',        swatch: 'sw-abyss' },
    { id: 'crimson',   name: '绯红之月', desc: '暗红色 · 玫瑰金',      swatch: 'sw-crimson' },
    { id: 'aurora',    name: '极光冰川', desc: '冷灰白 · 冰蓝',        swatch: 'sw-aurora' }
  ];
  var VALID = THEMES.map(function (t) { return t.id; });
  var COOKIE = 'gmzz_theme';
  var STORE = 'gmzz_theme';

  function readCookie() {
    var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function writeCookie(theme) {
    document.cookie = COOKIE + '=' + encodeURIComponent(theme) + '; Path=/; Max-Age=31536000; SameSite=Lax';
  }
  function readStore() {
    try { return localStorage.getItem(STORE) || ''; } catch (e) { return ''; }
  }
  function writeStore(theme) {
    try { localStorage.setItem(STORE, theme); } catch (e) {}
  }
  function normalize(t) { return VALID.indexOf(t) >= 0 ? t : 'parchment'; }

  // 初始主题：Cookie（服务端渲染已应用）> localStorage > 默认
  var current = normalize(readCookie() || readStore() || 'parchment');

  function apply(theme) {
    current = normalize(theme);
    document.documentElement.setAttribute('data-theme', current);
    writeStore(current);
    writeCookie(current);
    document.querySelectorAll('.theme-option').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-theme-id') === current);
      var check = el.querySelector('.check');
      if (check) check.textContent = el.getAttribute('data-theme-id') === current ? '✓' : '';
    });
    document.dispatchEvent(new CustomEvent('gmzz:themechange', { detail: { theme: current } }));
  }

  function saveToDatabase(theme) {
    // 仅在已登录时同步；失败静默（游客或网络问题不影响本地体验）
    fetch('/api/theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: theme })
    }).catch(function () {});
  }

  function set(theme, syncDb) {
    apply(theme);
    if (syncDb !== false) saveToDatabase(current);
  }

  function buildSwitcher() {
    if (document.getElementById('themeFab')) return;
    var fab = document.createElement('button');
    fab.id = 'themeFab';
    fab.className = 'theme-fab';
    fab.title = '切换主题';
    fab.setAttribute('aria-label', '切换主题');
    fab.textContent = '🎨';

    var pop = document.createElement('div');
    pop.id = 'themePop';
    pop.className = 'theme-pop';
    var title = document.createElement('h4');
    title.textContent = '选择主题';
    var options = document.createElement('div');
    options.className = 'theme-options';
    THEMES.forEach(function (t) {
      var btn = document.createElement('button');
      btn.className = 'theme-option';
      btn.setAttribute('data-theme-id', t.id);
      var sw = document.createElement('span');
      sw.className = 'swatch ' + t.swatch;
      var meta = document.createElement('span');
      meta.className = 'meta';
      var b = document.createElement('b'); b.textContent = t.name;
      var small = document.createElement('small'); small.textContent = t.desc;
      meta.appendChild(b); meta.appendChild(small);
      var check = document.createElement('span'); check.className = 'check';
      btn.appendChild(sw); btn.appendChild(meta); btn.appendChild(check);
      btn.addEventListener('click', function () { set(t.id, true); pop.classList.remove('show'); });
      options.appendChild(btn);
    });
    pop.appendChild(title); pop.appendChild(options);

    document.body.appendChild(fab);
    document.body.appendChild(pop);
    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      pop.classList.toggle('show');
    });
    document.addEventListener('click', function (e) {
      if (!pop.contains(e.target) && e.target !== fab) pop.classList.remove('show');
    });
    apply(current);
  }

  // 尽早应用，避免闪烁
  apply(current);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildSwitcher);
  } else {
    buildSwitcher();
  }

  // 登录后用数据库主题覆盖本地
  function syncFromAccount() {
    fetch('/api/user/status').then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.logged_in && d.theme && VALID.indexOf(d.theme) >= 0 && d.theme !== current) {
        apply(d.theme);
      }
    }).catch(function () {});
  }
  document.addEventListener('DOMContentLoaded', syncFromAccount);

  window.GMZZTheme = {
    THEMES: THEMES,
    get current() { return current; },
    apply: apply,
    set: set
  };
})();
