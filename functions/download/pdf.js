// Workers 无法在服务端生成 PDF：返回与 /print 完全一致的美化打印版 HTML，自动唤起浏览器另存为 PDF
import { loadData } from '../lib/store.mjs';
import { ensureInitialized } from '../lib/init.mjs';
import { renderPrintPage } from '../../pages-shared/data.mjs';
import { currentUser } from '../../pages-shared/auth.mjs';

export async function onRequestGet(context) {
  const { request, env } = context;
  await ensureInitialized(env);
  const user = await currentUser(request, env);
  if (!user) return Response.redirect(new URL('/login', request.url), 302);
  const data = await loadData(env);
  const html = renderPrintPage(data) +
    '<script>window.addEventListener("load", () => window.print())</script>';
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
