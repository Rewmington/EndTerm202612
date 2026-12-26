const fs = require('node:fs');
const path = require('node:path');

const desktopDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(desktopDir, '..');
const outDir = path.join(desktopDir, 'dist-web');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(path.join(repoRoot, 'index.html'), path.join(outDir, 'index.html'));
for (const dir of ['assets', 'data']) {
  fs.cpSync(path.join(repoRoot, dir), path.join(outDir, dir), {
    recursive: true,
    filter: (src) => path.basename(src) !== 'video' || !src.startsWith(path.join(repoRoot, 'assets'))
  });
}

for (const required of ['assets/sync.js', 'assets/app.js', 'assets/styles.css', 'data/questions.js', 'data/exams.js']) {
  if (!fs.existsSync(path.join(outDir, required))) {
    throw new Error('Missing desktop asset: ' + required);
  }
}

console.log('Desktop web assets prepared:', outDir);
