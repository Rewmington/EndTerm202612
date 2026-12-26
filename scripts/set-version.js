#!/usr/bin/env node
/**
 * 统一修改桌面端（Windows EXE）与安卓端（APK）的应用版本号。
 *
 * 用法：
 *   node scripts/set-version.js v1.1.4      # 带不带 v 前缀都可以
 *   node scripts/set-version.js 1.1.4
 *   TAG_NAME=v1.1.4 node scripts/set-version.js   # GitHub Actions 环境变量方式
 *
 * 不传参数时只打印当前版本号，不修改文件。
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PKG_JSON = path.join(ROOT, 'desktop-app', 'package.json');
const PKG_LOCK = path.join(ROOT, 'desktop-app', 'package-lock.json');
const BUILD_GRADLE = path.join(ROOT, 'android-app', 'app', 'build.gradle');

function readCurrent() {
  const pkg = JSON.parse(fs.readFileSync(PKG_JSON, 'utf8'));
  const gradle = fs.readFileSync(BUILD_GRADLE, 'utf8');
  const codeM = gradle.match(/versionCode\s+(\d+)/);
  const nameM = gradle.match(/versionName\s+'([^']+)'/);
  return {
    desktop: pkg.version,
    androidName: nameM ? nameM[1] : '(未找到)',
    androidCode: codeM ? codeM[1] : '(未找到)'
  };
}

function parseVersion(raw) {
  const clean = String(raw || '').trim().replace(/^[vV]/, '');
  if (!/^\d+(\.\d+){0,2}$/.test(clean)) {
    throw new Error(`无效版本号："${raw}"，应为 v主.次.修订（例如 v1.1.4）或 1.1.4`);
  }
  const [major, minor = '0', patch = '0'] = clean.split('.').map((n) => Number(n));
  const version = `${major}.${minor}.${patch}`;
  const versionCode = major * 10000 + minor * 100 + patch;
  return { version, versionCode };
}

function main() {
  const arg = process.argv[2] || process.env.TAG_NAME || process.env.RELEASE_TAG || '';
  const before = readCurrent();
  if (!String(arg).trim()) {
    console.log('当前版本：', JSON.stringify(before));
    console.log('用法：node scripts/set-version.js <版本号或标签，如 v1.1.4>');
    return;
  }

  const { version, versionCode } = parseVersion(arg);

  // 1. desktop-app/package.json
  const pkg = JSON.parse(fs.readFileSync(PKG_JSON, 'utf8'));
  pkg.version = version;
  if (pkg.build) {
    pkg.build.directories = pkg.build.directories || {};
    pkg.build.directories.output = `release-${version}`;
    pkg.build.nsis = pkg.build.nsis || {};
    pkg.build.portable = pkg.build.portable || {};
    pkg.build.nsis.artifactName = '背题助手-Windows安装版-v${version}.exe';
    pkg.build.portable.artifactName = '背题助手-Windows便携版-v${version}.exe';
  }
  fs.writeFileSync(PKG_JSON, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

  // 2. desktop-app/package-lock.json
  if (fs.existsSync(PKG_LOCK)) {
    const lock = JSON.parse(fs.readFileSync(PKG_LOCK, 'utf8'));
    lock.version = version;
    if (lock.packages && lock.packages['']) lock.packages[''].version = version;
    fs.writeFileSync(PKG_LOCK, JSON.stringify(lock, null, 2) + '\n', 'utf8');
  }

  // 3. android-app/app/build.gradle
  let gradle = fs.readFileSync(BUILD_GRADLE, 'utf8');
  if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+'[^']+'/.test(gradle)) {
    throw new Error('未在 android-app/app/build.gradle 中找到 versionCode / versionName');
  }
  gradle = gradle
    .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
    .replace(/versionName\s+'[^']+'/, `versionName '${version}'`);
  fs.writeFileSync(BUILD_GRADLE, gradle, 'utf8');

  console.log(`版本号已更新：v${version}（Android versionCode = ${versionCode}）`);
  console.log('修改前：', JSON.stringify(before));
  console.log('修改后：', JSON.stringify(readCurrent()));
}

try {
  main();
} catch (err) {
  console.error('set-version 失败：', err.message || err);
  process.exit(1);
}
