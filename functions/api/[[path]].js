// Cloudflare Pages Functions：/api/* 全部接口（D1 版，与 Node 版路由保持一致）
import {
  SESSION_COOKIE, serializeCookie, clearCookie, signSession, currentUser,
  checkPassword, hashPassword
} from '../../pages-shared/auth.mjs';
import { loadData, exportData, importFromJson, nowString } from '../lib/store.mjs';
import { ensureInitialized } from '../lib/init.mjs';
import { generateMarkdown } from '../../pages-shared/data.mjs';

const secret = env => env.SESSION_SECRET || 'gmzz_secret_key_2024';
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
});
const html = (body, status = 200, headers = {}) => new Response(body, {
  status, headers: { 'Content-Type': 'text/html; charset=utf-8', ...headers }
});
const redirect = (url, headers = {}) => new Response(null, { status: 302, headers: { Location: url, ...headers } });
const alertGo = (msg, url) => html(`<html><body><script>alert(${JSON.stringify(msg)});location.href=${JSON.stringify(url)};</script></body></html>`);
const alertBack = msg => html(`<html><body><script>alert(${JSON.stringify(msg)});history.back();</script></body></html>`);
const notFound = () => json({ success: false, message: '记录不存在' }, 404);
const safeName = value => decodeURIComponent(String(value || '')).replace(/[\\/]/g, '');
const bodyOf = async request => { try { return await request.json() || {}; } catch { return {}; } };

export async function onRequest(context) {
  const { request, env } = context;
  try {
    await ensureInitialized(env);
    return await route(request, env);
  } catch (err) {
    return json({ success: false, message: err.message }, 500);
  }
}

async function route(request, env) {
  const { pathname } = new URL(request.url);
  const method = request.method;
  const seg = pathname.split('/').filter(Boolean);
  const part = i => seg[i] || '';

  // ---------- 认证 ----------
  if (pathname === '/api/login' && method === 'POST') {
    const form = await request.formData();
    const username = String(form.get('username') || '');
    const password = String(form.get('password') || '');
    const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
    if (!user || !(await checkPassword(user.password_hash, password))) {
      return alertGo('用户名或密码错误', '/login');
    }
    const token = await signSession({ user_id: user.id, username: user.username, role: user.role }, secret(env));
    return redirect(user.role === 'admin' ? '/admin' : '/user', {
      'Set-Cookie': serializeCookie(SESSION_COOKIE, token)
    });
  }

  if (pathname === '/api/register' && method === 'POST') {
    const form = await request.formData();
    const username = String(form.get('username') || '');
    const password = String(form.get('password') || '');
    const confirm = String(form.get('confirm_password') || '');
    if (password !== confirm) return alertGo('两次密码不一致', '/register');
    if (username.length < 3 || password.length < 6) return alertGo('用户名至少3字符，密码至少6字符', '/register');
    const exists = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
    if (exists) return alertGo('用户名已存在', '/register');
    await env.DB.prepare('INSERT INTO users (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)')
      .bind(username, await hashPassword(password), 'user', nowString()).run();
    return alertGo('注册成功！请登录', '/login');
  }

  if (pathname === '/api/logout' && method === 'GET') {
    return redirect('/', { 'Set-Cookie': clearCookie(SESSION_COOKIE) });
  }

  if (pathname === '/api/user/status') {
    const user = await currentUser(request, env);
    return json(user
      ? { logged_in: true, username: user.username, role: user.role, theme: user.theme }
      : { logged_in: false });
  }

  const VALID_THEMES = ['mystic', 'parchment', 'abyss', 'crimson', 'aurora'];
  if (pathname === '/api/theme' && method === 'GET') {
    const user = await currentUser(request, env);
    return json({ theme: user ? user.theme : 'parchment' });
  }

  if (pathname === '/api/theme' && method === 'POST') {
    const user = await currentUser(request, env);
    if (!user) return json({ success: false, message: '未登录' }, 401);
    const d = await bodyOf(request);
    if (!VALID_THEMES.includes(d.theme)) return json({ success: false, message: '无效的主题' }, 400);
    await env.DB.prepare('UPDATE users SET theme = ? WHERE id = ?').bind(d.theme, user.id).run();
    return json({ success: true, theme: d.theme });
  }

  if (pathname === '/api/user/change-password' && method === 'POST') {
    const user = await currentUser(request, env);
    if (!user) return redirect('/login');
    const form = await request.formData();
    const current = String(form.get('current_password') || '');
    const next = String(form.get('new_password') || '');
    const confirm = String(form.get('confirm_password') || '');
    if (next !== confirm) return alertBack('两次密码不一致');
    if (next.length < 6) return alertBack('密码至少6字符');
    const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(user.id).first();
    if (!row || !(await checkPassword(row.password_hash, current))) return alertBack('当前密码错误');
    await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(await hashPassword(next), user.id).run();
    return alertGo('密码修改成功', '/user');
  }

  // ---------- 导出 ----------
  if (pathname === '/api/export-md' && method === 'POST') {
    const filename = `诡秘之主_序列途径_${nowString().replace(/[-: ]/g, '')}.md`;
    await env.DB.prepare('INSERT OR REPLACE INTO exports (name, content, created_at) VALUES (?, ?, ?)')
      .bind(filename, generateMarkdown(await loadData(env)), nowString()).run();
    return json({ success: true, filename, path: `D1://exports/${filename}` });
  }

  if (pathname === '/api/exports' && method === 'GET') {
    const rows = (await env.DB.prepare('SELECT name, content, created_at FROM exports ORDER BY created_at DESC').all()).results || [];
    return json({ success: true, files: rows.map(r => ({ name: r.name, size: r.content.length, time: r.created_at })) });
  }

  if (pathname === '/api/download/md-file' && method === 'GET') {
    const user = await currentUser(request, env);
    if (!user) return redirect('/login');
    return new Response(generateMarkdown(await loadData(env)), {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename=lord_of_mysteries.md'
      }
    });
  }

  // ---------- 管理后台（全部需要管理员会话） ----------
  if (pathname.startsWith('/api/admin')) {
    const user = await currentUser(request, env);
    if (!user) return redirect('/login');
    if (user.role !== 'admin') return redirect('/user');

    if (pathname === '/api/admin/stats') {
      const count = async sql => (await env.DB.prepare(sql).first()).c;
      return json({
        pathways: await count('SELECT COUNT(*) c FROM pathways'),
        sequences: await count('SELECT COUNT(*) c FROM sequences'),
        with_materials: await count("SELECT COUNT(*) c FROM sequences WHERE main_material IS NOT NULL AND main_material != ''"),
        with_rituals: await count("SELECT COUNT(*) c FROM sequences WHERE ritual IS NOT NULL AND ritual != ''")
      });
    }

    if (pathname === '/api/admin/pathways') {
      if (method === 'GET') {
        const rows = (await env.DB.prepare(`SELECT p.*, (SELECT COUNT(*) FROM sequences s WHERE s.pathway_id = p.id) AS sequence_count FROM pathways p ORDER BY p.id`).all()).results || [];
        return json(rows);
      }
      if (method === 'POST') {
        const d = await bodyOf(request);
        if (!d.name) return json({ success: false, message: '途径名称不能为空' }, 400);
        await env.DB.prepare('INSERT INTO pathways (name, english, alias, symbol, feature, related_chars, myth_form, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(d.name, d.english ?? '', d.alias ?? '', d.symbol ?? '', d.feature ?? '', d.related_chars ?? '', d.myth_form ?? '', d.color ?? '#4facfe').run();
        return json({ success: true });
      }
    }

    if (part(2) === 'pathway') {
      const id = part(3);
      const row = await env.DB.prepare('SELECT * FROM pathways WHERE id = ?').bind(id).first();
      if (part(4) === 'sequences' && method === 'GET') {
        const rows = (await env.DB.prepare('SELECT * FROM sequences WHERE pathway_id = ? ORDER BY seq_num DESC').bind(id).all()).results || [];
        return json(rows);
      }
      if (!row) return notFound();
      if (method === 'GET') return json(row);
      if (method === 'PUT') {
        const d = await bodyOf(request);
        const fields = ['name', 'english', 'alias', 'symbol', 'feature', 'related_chars', 'myth_form', 'color'];
        await env.DB.prepare(`UPDATE pathways SET ${fields.map(f => `${f} = ?`).join(', ')} WHERE id = ?`)
          .bind(...fields.map(f => d[f] !== undefined ? d[f] : row[f]), id).run();
        return json({ success: true });
      }
      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM sequences WHERE pathway_id = ?').bind(id).run();
        await env.DB.prepare('DELETE FROM pathways WHERE id = ?').bind(id).run();
        return json({ success: true });
      }
    }

    if (pathname === '/api/admin/sequences') {
      if (method === 'GET') {
        return json((await env.DB.prepare('SELECT id, pathway_id, seq_num, name FROM sequences ORDER BY id').all()).results || []);
      }
      if (method === 'POST') {
        const d = await bodyOf(request);
        if (!d.pathway_id || d.name === undefined) return json({ success: false, message: '途径和序列名称不能为空' }, 400);
        await env.DB.prepare('INSERT INTO sequences (pathway_id, seq_num, name, ability, main_material, aux_material, potion_look, ritual, role_rules, feature_look, myth_form) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(d.pathway_id, Number(d.seq_num ?? 9), d.name, d.ability ?? '', d.main_material ?? '', d.aux_material ?? '', d.potion_look ?? '', d.ritual ?? '', d.role_rules ?? '', d.feature_look ?? '', d.myth_form ?? '').run();
        return json({ success: true });
      }
    }

    if (part(2) === 'sequence') {
      const id = part(3);
      const row = await env.DB.prepare('SELECT * FROM sequences WHERE id = ?').bind(id).first();
      if (!row) return notFound();
      if (method === 'GET') return json(row);
      if (method === 'PUT') {
        const d = await bodyOf(request);
        const fields = ['seq_num', 'name', 'ability', 'main_material', 'aux_material', 'potion_look', 'ritual', 'role_rules', 'feature_look', 'myth_form'];
        await env.DB.prepare(`UPDATE sequences SET ${fields.map(f => `${f} = ?`).join(', ')} WHERE id = ?`)
          .bind(...fields.map(f => d[f] !== undefined ? d[f] : row[f]), id).run();
        return json({ success: true });
      }
      if (method === 'DELETE') {
        await env.DB.prepare('DELETE FROM sequences WHERE id = ?').bind(id).run();
        return json({ success: true });
      }
    }

    if (pathname === '/api/admin/backup' && method === 'POST') {
      const name = `gmzz_backup_${nowString().replace(/[-: ]/g, '')}.json`;
      await env.DB.prepare('INSERT OR REPLACE INTO backups (name, data, created_at) VALUES (?, ?, ?)')
        .bind(name, JSON.stringify(await exportData(env)), nowString()).run();
      return json({ success: true, message: `备份已创建: ${name}` });
    }

    if (pathname === '/api/admin/backups' && method === 'GET') {
      const rows = (await env.DB.prepare('SELECT name, data, created_at FROM backups ORDER BY created_at DESC').all()).results || [];
      return json(rows.map(r => ({ name: r.name, size: Math.floor(r.data.length / 1024), time: r.created_at })));
    }

    if (part(2) === 'backup' && part(3) === 'download' && method === 'GET') {
      const row = await env.DB.prepare('SELECT data FROM backups WHERE name = ?').bind(safeName(part(4))).first();
      if (!row) return notFound();
      return new Response(row.data, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="${safeName(part(4))}"` } });
    }

    if (part(2) === 'backup' && part(3) === 'restore' && method === 'POST') {
      const row = await env.DB.prepare('SELECT data FROM backups WHERE name = ?').bind(safeName(part(4))).first();
      if (!row) return json({ success: false, message: '备份文件不存在' });
      await importFromJson(env, JSON.parse(row.data));
      return json({ success: true, message: '恢复成功!' });
    }

    if (pathname === '/api/admin/backup/upload' && method === 'POST') {
      const form = await request.formData();
      const file = form.get('file');
      if (!file || typeof file.text !== 'function') return json({ success: false, message: '没有上传文件' });
      try {
        const data = JSON.parse(await file.text());
        await importFromJson(env, data);
        const name = safeName(file.name || `gmzz_backup_${Date.now()}.json`);
        await env.DB.prepare('INSERT OR REPLACE INTO backups (name, data, created_at) VALUES (?, ?, ?)')
          .bind(name, JSON.stringify(data), nowString()).run();
        return json({ success: true, message: '恢复成功!' });
      } catch (err) {
        return json({ success: false, message: `恢复失败: ${err.message}` });
      }
    }

    if (part(2) === 'backup' && method === 'DELETE') {
      const name = safeName(part(3));
      await env.DB.prepare('DELETE FROM backups WHERE name = ?').bind(name).run();
      return json({ success: true, message: '删除成功' });
    }

    if (pathname === '/api/admin/change-password' && method === 'POST') {
      const d = await bodyOf(request);
      if (d.new_password !== d.confirm_password) return json({ success: false, message: '两次密码不一致' });
      if (!d.new_password || d.new_password.length < 6) return json({ success: false, message: '密码至少6个字符' });
      await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(await hashPassword(d.new_password), user.id).run();
      return json({ success: true, message: '密码修改成功' });
    }
  }

  return json({ success: false, message: '接口不存在' }, 404);
}
