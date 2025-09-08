const fs = require('fs');
const path = require('path');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function writeFile(filePath, content) {
  fs.writeFileSync(filePath, content, 'utf8');
}

function minifyCss(css) {
  // Remove comments and collapse whitespace
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([:;{},>])\s*/g, '$1')
    .trim();
}

function obfuscateJsWithBase64(js) {
  // UTF-8 safe base64 wrapper decoded in browser using TextDecoder
  const b64 = Buffer.from(js, 'utf8').toString('base64');
  return `(() => { try { const _b64='${b64}'; const bin = atob(_b64); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); const code = new TextDecoder('utf-8').decode(bytes); (0, eval)(code); } catch (e) { console.error('App error', e); } })();`;
}

function inlineAssets(indexHtml, css, js) {
  let result = indexHtml;

  // Inline CSS: replace exact link (as present in the project)
  result = result.replace(
    /<link\s+rel="stylesheet"\s+href="style\.css">/,
    `<style>${css}</style>`
  );

  // Inline JS: replace script tag that loads main.js
  result = result.replace(
    /<script\s+src="\.\/main\.js"><\/script>/,
    `<script>${js}</script>`
  );

  return result;
}

(function build() {
  const root = process.cwd();
  const indexPath = path.join(root, 'index.html');
  const cssPath = path.join(root, 'style.css');
  const jsPath = path.join(root, 'main.js');

  if (!fs.existsSync(indexPath) || !fs.existsSync(cssPath) || !fs.existsSync(jsPath)) {
    console.error('Missing required files: index.html, style.css, or main.js');
    process.exit(1);
  }

  const rawIndex = readFile(indexPath);
  const rawCss = readFile(cssPath);
  const rawJs = readFile(jsPath);

  const minCss = minifyCss(rawCss);
  const obfJs = obfuscateJsWithBase64(rawJs);

  const inlined = inlineAssets(rawIndex, minCss, obfJs);

  const distDir = path.join(root, 'dist');
  ensureDir(distDir);
  const outPath = path.join(distDir, 'index.html');
  writeFile(outPath, inlined);

  console.log('✔ Built protected file at dist/index.html');
})(); 