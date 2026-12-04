// Workers 无法在服务端生成 PDF：返回带自动打印脚本的打印版 HTML，由浏览器另存为 PDF
import { loadData } from '../lib/store.mjs';
import { ensureInitialized } from '../lib/init.mjs';
import { generatePrintHtml } from '../../pages-shared/data.mjs';

export async function onRequestGet({ env }) {
  await ensureInitialized(env);
  const data = await loadData(env);
  const html = generatePrintHtml(data) +
    '<script>window.addEventListener("load", () => window.print())</script>';
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
