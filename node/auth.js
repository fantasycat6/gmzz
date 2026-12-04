// 轻量签名 Cookie 会话（无需服务端 session 存储），兼容原 Flask 登录行为
'use strict';
const crypto = require('node:crypto');
const { findUserById } = require('./db');

const SECRET = 'gmzz_secret_key_2024';
const COOKIE = 'gmzz_session';

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token) {
  if (!token || typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    // 会话绑定的用户必须仍然存在
    const user = findUserById(payload.user_id);
    if (!user || user.role !== payload.role) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(part => {
    const i = part.indexOf('=');
    if (i < 0) return ['', ''];
    return [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
  }));
}

function getSession(req) {
  return verify(parseCookies(req.headers.cookie)[COOKIE]);
}

function setSession(res, user) {
  const token = sign({ user_id: user.id, username: user.username, role: user.role });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 3600 * 1000 });
}

function clearSession(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax' });
}

function requireLogin(req, res, next) {
  const session = getSession(req);
  if (!session) return res.redirect('/login');
  req.session = session;
  next();
}

function requireAdmin(req, res, next) {
  const session = getSession(req);
  if (!session) return res.redirect('/login');
  if (session.role !== 'admin') return res.redirect('/user');
  req.session = session;
  next();
}

function alertGo(msg, url) {
  return `<html><body><script>alert(${JSON.stringify(msg)});location.href=${JSON.stringify(url)};</script></body></html>`;
}

function alertBack(msg) {
  return `<html><body><script>alert(${JSON.stringify(msg)});history.back();</script></body></html>`;
}

module.exports = { getSession, setSession, clearSession, requireLogin, requireAdmin, alertGo, alertBack, COOKIE };
