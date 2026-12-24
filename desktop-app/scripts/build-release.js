const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const electronBuilder = require('electron-builder');

const desktopDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(desktopDir, '..');
const pkg = require(path.join(desktopDir, 'package.json'));

async function main() {
  // WorkBuddy 终端可能带有 ELECTRON_RUN_AS_NODE=1，必须清除。
  delete process.env.ELECTRON_RUN_AS_NODE;
  process.env.CSC_IDENTITY_AUTO_DISCOVERY = 'false';

  const rceditSrc = path.join(desktopDir, 'node_modules', 'electron-winstaller', 'vendor', 'rcedit.exe');
  const rceditDir = path.join(desktopDir, 'build', 'rcedit');
  fs.mkdirSync(rceditDir, { recursive: true });
  fs.copyFileSync(rceditSrc, path.join(rceditDir, 'rcedit-x64.exe'));
  fs.copyFileSync(rceditSrc, path.join(rceditDir, 'rcedit-x86.exe'));
  process.env.ELECTRON_BUILDER_RCEDIT_PATH = rceditDir;

  const electronDist = path.join(desktopDir, 'node_modules', 'electron', 'dist');
  if (!fs.existsSync(path.join(electronDist, 'electron.exe'))) {
    throw new Error('本地 Electron 二进制不存在，请先准备 node_modules/electron/dist/electron.exe');
  }

  if (!process.argv.includes('--copy-only')) {
    const targets = electronBuilder.Platform.WINDOWS.createTarget(['nsis', 'portable'], electronBuilder.Arch.x64);
    await electronBuilder.build({
      targets,
      projectDir: desktopDir,
      config: {
        electronDist,
        win: {
          signExecutable: false,
          signAndEditExecutable: true
        }
      }
    });
  }

  const releaseDir = path.join(desktopDir, pkg.build.directories.output || 'release');
  const names = [
    `背题助手-Windows安装版-v${pkg.version}.exe`,
    `背题助手-Windows便携版-v${pkg.version}.exe`
  ];
  for (const name of names) {
    const src = path.join(releaseDir, name);
    if (!fs.existsSync(src)) throw new Error('打包器未生成预期文件：' + src);
    const dest = path.join(repoRoot, name);
    fs.copyFileSync(src, dest);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex');
    console.log(`\n交付文件：${dest}`);
    console.log(`大小：${(fs.statSync(dest).size / 1024 / 1024).toFixed(1)} MB`);
    console.log(`SHA-256：${hash}`);
  }
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
