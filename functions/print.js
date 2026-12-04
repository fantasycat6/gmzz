// 打印页（登录后可见）
import { currentUser } from '../pages-shared/auth.mjs';
import { loadData } from './lib/store.mjs';
import { ensureInitialized } from './lib/init.mjs';
import { renderPrintPage } from '../pages-shared/data.mjs';

export async function onRequestGet(context) {
  const { request, env } = context;
  await ensureInitialized(env);
  const user = await currentUser(request, env);
  if (!user) return Response.redirect(new URL('/login', request.url).toString(), 302);
  const data = await loadData(env);
  return new Response(renderPrintPage(data), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}
