// 生成 public/favicon.ico（纯 Node，无第三方依赖）。
// 图案：深紫底 + 金色圆环与眼睛，呼应站点主题。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const SIZES = [16, 32, 48, 64];
const SAMPLES = 4;

function mix(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function sample(x, y) {
  // 圆角矩形背景
  const half = 30, radius = 11;
  const dx = Math.max(Math.abs(x) - (half - radius), 0);
  const dy = Math.max(Math.abs(y) - (half - radius), 0);
  if (Math.abs(x) > half || Math.abs(y) > half || dx * dx + dy * dy > radius * radius) {
    return [0, 0, 0, 0];
  }
  const t = Math.min(1, Math.max(0, (x + y + 64) / 128));
  let color = [mix(38, 18, t), mix(28, 13, t), mix(66, 38, t), 255];

  // 金色圆环
  const d = Math.hypot(x, y);
  if (d >= 23.2 && d <= 25.6) {
    color = [236, 200, 122, 255];
  } else if (d >= 21.6 && d < 23.2) {
    color = [mix(150, 236, (d - 21.6) / 1.6), mix(122, 200, (d - 21.6) / 1.6), mix(70, 122, (d - 21.6) / 1.6), 255];
  }

  // 中央眼睛：杏仁轮廓 + 深色瞳孔
  const almond = Math.abs(x) <= 20 && Math.abs(y) <= 9 * (1 - (x / 20) ** 2);
  if (almond) {
    if (Math.hypot(x, y) < 8) {
      color = [23, 17, 44, 255];
      if (Math.hypot(x + 2.4, y + 2.6) < 2.2) color = [255, 236, 180, 255];
      if (Math.hypot(x, y) < 3.2) color = [236, 200, 122, 255];
    } else {
      color = [236, 200, 122, 255];
    }
  }
  return color;
}

function renderPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    const row = py * (size * 4 + 1);
    raw[row] = 0; // filter: none
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const nx = ((px + (sx + 0.5) / SAMPLES) / size) * 64 - 32;
          const ny = ((py + (sy + 0.5) / SAMPLES) / size) * 64 - 32;
          const c = sample(nx, ny);
          const weight = c[3] / 255;
          r += c[0] * weight; g += c[1] * weight; b += c[2] * weight; a += c[3];
        }
      }
      const n = SAMPLES * SAMPLES;
      const alpha = a / n;
      const offset = row + 1 + px * 4;
      raw[offset] = alpha ? Math.round(r / (a / 255)) : 0;
      raw[offset + 1] = alpha ? Math.round(g / (a / 255)) : 0;
      raw[offset + 2] = alpha ? Math.round(b / (a / 255)) : 0;
      raw[offset + 3] = Math.round(alpha);
    }
  }

  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  const crc32 = buf => {
    let c = 0xffffffff;
    for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
    return Buffer.concat([head, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function buildIco() {
  const images = SIZES.map(size => ({ size, data: renderPng(size) }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const entries = [];
  for (const { size, data } of images) {
    const e = Buffer.alloc(16);
    e[0] = size === 256 ? 0 : size;
    e[1] = size === 256 ? 0 : size;
    e[2] = 0; e[3] = 0;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    entries.push(e);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...images.map(i => i.data)]);
}

const dest = path.join(ROOT, 'public', 'favicon.ico');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, buildIco());
console.log(`已生成 public/favicon.ico (${SIZES.join('/')}px)`);
