// 首页：从 D1 读取数据并用预编译 EJS 模板渲染（Workers 禁用运行时 eval）
import renderIndex from '../pages-shared/index-template.generated.mjs';
import { htmlEscape } from '../pages-shared/auth.mjs';
import { loadData } from './lib/store.mjs';
import { ensureInitialized } from './lib/init.mjs';

export async function onRequestGet({ env }) {
  await ensureInitialized(env);
  const data = await loadData(env);
  const html = renderIndex({
    paths: data['途径'],
    background: data['背景设定'],
    pathways: data['途径'].map(p => p['名称'])
  }, htmlEscape);
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
