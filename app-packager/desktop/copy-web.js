'use strict';

const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '..', '..', 'web-app');
const dest = path.resolve(__dirname, 'web');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === 'tao-icon-png.html') continue;
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

fs.rmSync(dest, { recursive: true, force: true });
copyDir(src, dest);

// Bundle pdfmake & html2canvas locally so the standalone .EXE works 100% OFFLINE!
const vendorDir = path.join(dest, 'vendor');
fs.mkdirSync(vendorDir, { recursive: true });
const vendorFiles = [
  [path.join(__dirname, 'node_modules', 'pdfmake', 'build', 'pdfmake.min.js'), 'pdfmake.min.js'],
  [path.join(__dirname, 'node_modules', 'pdfmake', 'build', 'vfs_fonts.js'), 'vfs_fonts.js'],
  [path.join(__dirname, 'node_modules', 'html2canvas', 'dist', 'html2canvas.min.js'), 'html2canvas.min.js']
];
for (const [fromFile, outName] of vendorFiles) {
  if (fs.existsSync(fromFile)) {
    fs.copyFileSync(fromFile, path.join(vendorDir, outName));
  }
}

console.log('[OK] Copied web-app + offline vendor libs -> desktop/web');
