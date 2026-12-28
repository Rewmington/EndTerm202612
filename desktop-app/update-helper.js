'use strict';

/**
 * 构造用于应用内更新的 PowerShell 脚本（纯字符串处理，便于独立测试）。
 * 通过 powershell -EncodedCommand (UTF-16LE Base64) 执行，天然支持中文路径，无需写批处理文件。
 * mode:
 *   - 'nsis'     : 等待旧进程退出 -> 运行安装包 /S 静默安装 -> 重新启动已安装程序
 *   - 'portable' : 等待旧进程退出 -> 覆盖便携版 exe -> 重新启动便携版
 */
function psQuote(value) {
  return "'" + String(value == null ? '' : value).replace(/'/g, "''") + "'";
}

function buildApplyScript(opts) {
  const o = opts || {};
  const mode = o.mode === 'portable' ? 'portable' : 'nsis';
  const parentPid = Math.max(0, parseInt(o.parentPid, 10) || 0);
  const srcPath = String(o.sourcePath || '');
  const targetExe = String(o.targetExe || '');
  if (!srcPath || !targetExe || !/^([a-zA-Z]:\\|\\\\)/.test(targetExe)) {
    throw new Error('更新路径不合法');
  }

  const lines = [
    "$ErrorActionPreference = 'Continue'",
    parentPid > 0 ? `Wait-Process -Id ${parentPid} -Timeout 60 -ErrorAction SilentlyContinue` : '',
    'Start-Sleep -Milliseconds 1000'
  ];
  if (mode === 'nsis') {
    lines.push(
      `$proc = Start-Process -FilePath ${psQuote(srcPath)} -ArgumentList '/S' -PassThru`,
      'if ($proc) { $proc.WaitForExit() }',
      'Start-Sleep -Seconds 2',
      `if (Test-Path -LiteralPath ${psQuote(targetExe)}) { Start-Process -FilePath ${psQuote(targetExe)} }`
    );
  } else {
    lines.push(
      '$copied = $false',
      'for ($i = 0; $i -lt 30 -and -not $copied; $i++) {',
      `  try { Copy-Item -LiteralPath ${psQuote(srcPath)} -Destination ${psQuote(targetExe)} -Force -ErrorAction Stop; $copied = $true }`,
      '  catch { Start-Sleep -Seconds 1 }',
      '}',
      `if ($copied -and (Test-Path -LiteralPath ${psQuote(targetExe)})) { Start-Process -FilePath ${psQuote(targetExe)} }`
    );
  }
  return lines.filter(Boolean).join('\r\n');
}

function encodePowerShell(script) {
  return Buffer.from(String(script), 'utf16le').toString('base64');
}

module.exports = { buildApplyScript, encodePowerShell };
