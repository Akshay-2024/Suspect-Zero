import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.join(process.cwd(), 'public', 'icons');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    rgbaBuffer.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function renderPoliceBadgeIcon(size, maskable = false) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.66 : 0.72;

  // Tactical Police Shield silhouette
  const shieldOuter = [
    [0.0, -0.4],
    [0.34, -0.28],
    [0.31, 0.08],
    [0.0, 0.42],
    [-0.31, 0.08],
    [-0.34, -0.28],
  ];

  const shieldInner = [
    [0.0, -0.31],
    [0.25, -0.21],
    [0.23, 0.05],
    [0.0, 0.32],
    [-0.23, 0.05],
    [-0.25, -0.21],
  ];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = (x + 0.5) / size - 0.5;
      const ny = (y + 0.5) / size - 0.5;

      // Dual Police Blue (left) & Siren Red (right) ambient radial glow on #06080F
      const blueDist = Math.hypot(nx + 0.2, ny + 0.12);
      const redDist = Math.hypot(nx - 0.2, ny + 0.12);
      const blueGlow = Math.max(0, 1 - blueDist * 2.1);
      const redGlow = Math.max(0, 1 - redDist * 2.1);

      let r = Math.round(6 + redGlow * 55 + blueGlow * 6);
      let g = Math.round(8 + blueGlow * 26 + redGlow * 8);
      let b = Math.round(15 + blueGlow * 75 + redGlow * 10);

      // Outer split police ring for non-maskable icon
      const dist = Math.hypot(nx, ny);
      if (!maskable && dist > 0.445 && dist < 0.468) {
        if (nx < 0) {
          r = 59;
          g = 130;
          b = 246;
        } else {
          r = 239;
          g = 68;
          b = 68;
        }
      }

      const sx = nx / scale;
      const sy = ny / scale;

      const inOuter = pointInPolygon(sx, sy, shieldOuter);
      const inInner = pointInPolygon(sx, sy, shieldInner);

      if (inOuter && !inInner) {
        // Split Blue/Red outer shield frame
        if (sx < 0) {
          r = 96;
          g = 165;
          b = 250;
        } else {
          r = 248;
          g = 113;
          b = 113;
        }
      } else if (inInner) {
        // Inner dark tactical shield with siren core
        if (sx < -0.015) {
          r = 29;
          g = 78;
          b = 216;
        } else if (sx > 0.015) {
          r = 220;
          g = 38;
          b = 38;
        } else {
          // Crisp silver/white center divider
          r = 241;
          g = 245;
          b = 249;
        }

        // Crosshair / Target circle in center
        const targetDist = Math.hypot(sx, sy + 0.02);
        if (targetDist > 0.085 && targetDist < 0.115) {
          r = 248;
          g = 250;
          b = 252;
        } else if (targetDist < 0.038) {
          r = 248;
          g = 250;
          b = 252;
        }
      }

      buf[idx] = Math.min(255, r);
      buf[idx + 1] = Math.min(255, g);
      buf[idx + 2] = Math.min(255, b);
      buf[idx + 3] = 255;
    }
  }

  return encodePng(size, size, buf);
}

const targets = [
  { name: 'icon-192x192.png', size: 192, maskable: false },
  { name: 'icon-512x512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512x512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const t of targets) {
  const png = renderPoliceBadgeIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(outDir, t.name), png);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#0E172D"/>
      <stop offset="100%" stop-color="#06080F"/>
    </radialGradient>
    <linearGradient id="sirenSplit" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3B82F6"/>
      <stop offset="49%" stop-color="#2563EB"/>
      <stop offset="51%" stop-color="#DC2626"/>
      <stop offset="100%" stop-color="#EF4444"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="url(#bg)"/>
  <rect x="20" y="20" width="472" height="472" rx="84" fill="none" stroke="url(#sirenSplit)" stroke-opacity="0.7" stroke-width="8"/>
  <path d="M256 84 L404 138 L390 290 L256 428 L122 290 L108 138 Z" fill="url(#sirenSplit)" stroke="#93C5FD" stroke-opacity="0.45" stroke-width="8"/>
  <line x1="256" y1="96" x2="256" y2="416" stroke="#F8FAFC" stroke-width="8" stroke-opacity="0.85"/>
  <circle cx="256" cy="242" r="52" fill="none" stroke="#F8FAFC" stroke-width="14"/>
  <circle cx="256" cy="242" r="18" fill="#F8FAFC"/>
</svg>`;

fs.writeFileSync(path.join(outDir, 'crown.svg'), svg, 'utf8');
console.log('Generated Suspect Zero police blue/red PWA icons in public/icons/');
