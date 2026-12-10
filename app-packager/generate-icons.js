'use strict';

/**
 * Zero-dependency PNG & ICO icon generator for XENO GROUP.
 * Generates crisp icon-192.png, icon-512.png, icon-256.png, and Windows icon.ico
 * using only Node.js built-in zlib/fs/path.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function isInsideX(nx, ny) {
  // Normalized coordinates in [0..512] matching our XENO GROUP vector logo
  if (ny < 118 || ny > 394 || nx < 118 || nx > 394) return false;
  // Two crisp diagonal strokes of width ~65px centered on (256, 256)
  const halfW = 34;
  // Diagonal 1: from (150, 118) to (362, 394) -> (x - 256) * 276 - (y - 256) * 212
  const d1 = Math.abs((nx - 256) - (ny - 256) * 0.768);
  const d2 = Math.abs((nx - 256) + (ny - 256) * 0.768);
  return d1 <= halfW || d2 <= halfW;
}

function renderXenoPng(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const rBg = 0xD7, gBg = 0x19, bBg = 0x20; // #D71920 XENO Red

  for (let y = 0; y < size; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      // 2x2 supersampling for crisp edges
      let hits = 0;
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const nx = ((x + (sx + 0.5) * 0.5) / size) * 512;
          const ny = ((y + (sy + 0.5) * 0.5) / size) * 512;
          if (isInsideX(nx, ny)) hits++;
        }
      }
      const t = hits / 4;
      const off = rowStart + 1 + x * 4;
      raw[off] = Math.round(rBg + (255 - rBg) * t);
      raw[off + 1] = Math.round(gBg + (255 - gBg) * t);
      raw[off + 2] = Math.round(bBg + (255 - bBg) * t);
      raw[off + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function wrapPngInIco(pngBuf) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(1, 4); // 1 image

  const entry = Buffer.alloc(16);
  entry[0] = 0; // 256px
  entry[1] = 0; // 256px
  entry[2] = 0; // palette
  entry[3] = 0;
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(pngBuf.length, 8);
  entry.writeUInt32LE(22, 12); // offset = 6 + 16

  return Buffer.concat([header, entry, pngBuf]);
}

function main() {
  const rootDir = path.resolve(__dirname, '..');
  const webIconsDir = path.join(rootDir, 'web-app', 'icons');
  const desktopBuildDir = path.join(__dirname, 'desktop', 'build');
  fs.mkdirSync(webIconsDir, { recursive: true });
  fs.mkdirSync(desktopBuildDir, { recursive: true });

  const png192 = renderXenoPng(192);
  const png256 = renderXenoPng(256);
  const png512 = renderXenoPng(512);
  const ico256 = wrapPngInIco(png256);

  fs.writeFileSync(path.join(webIconsDir, 'icon-192.png'), png192);
  fs.writeFileSync(path.join(webIconsDir, 'icon-512.png'), png512);
  fs.writeFileSync(path.join(desktopBuildDir, 'icon.png'), png512);
  fs.writeFileSync(path.join(desktopBuildDir, 'icon.ico'), ico256);

  // Update web-app/manifest.json to include the newly generated PNG icons
  const manifestPath = path.join(rootDir, 'web-app', 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      manifest.icons = [
        { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        { src: './icons/icon-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
        { src: './icons/icon-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' }
      ];
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    } catch (_) {}
  }

  console.log('[OK] Generated icon-192.png, icon-512.png, desktop/build/icon.png, desktop/build/icon.ico & updated manifest.json');
}

main();
