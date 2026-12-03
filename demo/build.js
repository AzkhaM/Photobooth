// Gabungkan jadi satu file HTML demo: node demo/build.js
const fs = require('fs'), p = f => fs.readFileSync(f, 'utf8');
let html = p('public/index.html');
html = html.replace('<link rel="stylesheet" href="style.css">', `<style>${p('public/style.css')}</style>`)
  .replace('<script src="app.js"></script>', `<script>${p('lib/engine.js').replace('})(this);', '})(window);')}</script>\n<script>${p('demo/shim.js')}</script>\n<script>${p('public/app.js')}</script>`);
fs.writeFileSync(process.argv[2] || 'demo/index.html', '<!DOCTYPE html>\n' + html.replace(/^<!doctype html>\n?/i, ''));
