'use strict';

const fs = require('fs');
const path = require('path');

const webAppDir = path.resolve(__dirname, '..', '..', 'web-app');
const vendorDir = path.join(webAppDir, 'vendor');
fs.mkdirSync(vendorDir, { recursive: true });

const vendorFiles = [
  [path.join(__dirname, 'node_modules', 'pdfmake', 'build', 'pdfmake.min.js'), 'pdfmake.min.js'],
  [path.join(__dirname, 'node_modules', 'pdfmake', 'build', 'vfs_fonts.js'), 'vfs_fonts.js'],
  [path.join(__dirname, 'node_modules', 'html2canvas', 'dist', 'html2canvas.min.js'), 'html2canvas.min.js']
];

for (const [src, name] of vendorFiles) {
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(vendorDir, name));
  }
}

console.log('[OK] Bundled offline pdfmake & html2canvas -> web-app/vendor');
