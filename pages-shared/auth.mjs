// Cloudflare Workers/Pages 运行时通用认证工具（Web Crypto，无 Node 内置模块）
'use strict';

const encoder = new TextEncoder();
export const SESSION_COOKIE = 'gmzz_session';

const toHex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
const fromHex = hex => Uint8Array.from(String(hex).match(/../g) || [], b => parseInt(b, 16));

export function parseCookies(header = '') {
  return Object.fromEntries(String(header).split(';').map(part => {
    const i = part.indexOf('=');
    if (i < 0) return ['', ''];
    try { return [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())]; }
    catch { return [part.slice(0, i).trim(), part.slice(i + 1).trim()]; }
  }));
}

export function serializeCookie(name, value, maxAge = 7 * 24 * 3600) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export const clearCookie = name => `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

// Cloudflare Workers 的 PBKDF2 最多支持 100000 次迭代，本地 Node 可兼容更高次数
const MAX_PBKDF2_ITERATIONS = 100000;

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(12))
    .reduce((s, b) => s + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62], '');
  const bits = await deriveBits(String(password), salt, MAX_PBKDF2_ITERATIONS);
  return `pbkdf2:sha256:${MAX_PBKDF2_ITERATIONS}$${salt}$${toHex(bits)}`;
}

export async function checkPassword(stored, password) {
  try {
    const [prefix, salt, hex] = String(stored).split('$');
    const [method, alg, iterations] = String(prefix).split(':');
    if (method !== 'pbkdf2' || alg !== 'sha256') return false;
    if (Number(iterations) > MAX_PBKDF2_ITERATIONS) return false;
    const expected = fromHex(hex);
    const actual = new Uint8Array(await deriveBits(String(password), salt, Number(iterations), expected.length * 8));
    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
    return diff === 0;
  } catch {
    return false;
  }
}

async function deriveBits(password, salt, iterations, length = 256) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode(salt), iterations, hash: 'SHA-256' },
    key, length
  );
}

async function hmac(value, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}

const base64url = bytes => {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64url = text => {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
};

export async function signSession(payload, secret) {
  const body = base64url(encoder.encode(JSON.stringify(payload)));
  return `${body}.${await hmac(body, secret)}`;
}

export async function verifySessionToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig || (await hmac(body, secret)) !== sig) return null;
  try {
    return JSON.parse(new TextDecoder().decode(fromBase64url(body)));
  } catch {
    return null;
  }
}

export async function currentUser(request, env) {
  const token = parseCookies(request.headers.get('Cookie') || '')[SESSION_COOKIE];
  const payload = await verifySessionToken(token, env.SESSION_SECRET || 'gmzz_secret_key_2024');
  if (!payload?.user_id) return null;
  const user = await env.DB.prepare('SELECT id, username, role, theme FROM users WHERE id = ?').bind(payload.user_id).first();
  if (!user || user.role !== payload.role) return null;
  return { ...user, user_id: user.id, theme: user.theme || 'parchment' };
}

export function htmlEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
