// Folds the built game into one file, dist/elf-hunt.html, that runs from anywhere.
const fs = require('fs'), path = require('path');
const dist = path.join(__dirname, '..', 'dist');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
let js = '';
html = html.replace(/\s*<script type="module"[^>]*src="\.\/([^"]+)"><\/script>/, (_, f) => { js = fs.readFileSync(path.join(dist, f), 'utf8').replace(/<\/script/g, '<\\/script'); return ''; });
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)">/, (_, f) => '<style>' + fs.readFileSync(path.join(dist, f), 'utf8') + '</style>');
if (!js) throw new Error('no script found in dist/index.html');
html = html.replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
fs.writeFileSync(path.join(dist, 'elf-hunt.html'), html);
console.log('dist/elf-hunt.html', (html.length / 1024).toFixed(0) + ' KB');
