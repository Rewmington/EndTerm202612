#!/usr/bin/env python3
"""Build the signed offline Android APK and copy it to the repository root."""
from __future__ import annotations

import hashlib
import os
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ANDROID_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = ANDROID_DIR.parent
BUILT_APK = ANDROID_DIR / "app" / "build" / "outputs" / "apk" / "release" / "app-release.apk"


def apk_name() -> str:
    gradle = (ANDROID_DIR / "app" / "build.gradle").read_text(encoding="utf-8")
    m = re.search(r"versionName\s+'([^']+)'", gradle)
    if not m:
        raise SystemExit("未在 app/build.gradle 中找到 versionName")
    return f"背题助手-v{m.group(1)}.apk"


def find_sdk() -> Path:
    props = ANDROID_DIR / "local.properties"
    if props.exists():
        for line in props.read_text(encoding="utf-8").splitlines():
            if line.startswith("sdk.dir="):
                raw = line.split("=", 1)[1].replace("\\\\", "\\")
                return Path(raw)
    for key in ("ANDROID_HOME", "ANDROID_SDK_ROOT"):
        if os.environ.get(key):
            return Path(os.environ[key])
    local_appdata = os.environ.get("LOCALAPPDATA")
    if local_appdata:
        return Path(local_appdata) / "Android" / "Sdk"
    raise SystemExit("未找到 Android SDK，请先设置 local.properties 或 ANDROID_HOME。")


def run(cmd: list[str]) -> None:
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=ANDROID_DIR, check=True)


def main() -> None:
    gradlew = ANDROID_DIR / ("gradlew.bat" if os.name == "nt" else "gradlew")
    run([str(gradlew), "assembleRelease", "--no-daemon"])
    if not BUILT_APK.exists():
        raise SystemExit(f"未找到构建产物：{BUILT_APK}")

    with zipfile.ZipFile(BUILT_APK) as zf:
        names = set(zf.namelist())
        required = {
            "assets/index.html",
            "assets/mobile.css",
            "assets/mobile.js",
            "assets/assets/app.js",
            "assets/assets/sync.js",
            "assets/assets/styles.css",
            "assets/data/questions.js",
            "assets/data/exams.js",
            "classes.dex",
        }
        missing = sorted(required - names)
        if missing:
            raise SystemExit(f"APK 缺少必要文件：{missing}")
        html = zf.read("assets/index.html").decode("utf-8")
        if "mobile.css" not in html or "mobile.js" not in html:
            raise SystemExit("APK 内 index.html 未注入移动端适配资源")

    sdk = find_sdk()
    build_tools = sorted((sdk / "build-tools").iterdir(), reverse=True)
    apksigner = next(
        (d / ("apksigner.bat" if os.name == "nt" else "apksigner") for d in build_tools
         if (d / ("apksigner.bat" if os.name == "nt" else "apksigner")).exists()),
        None,
    )
    if apksigner:
        run([str(apksigner), "verify", "--verbose", str(BUILT_APK)])

    DEST_APK = PROJECT_ROOT / apk_name()
    shutil.copy2(BUILT_APK, DEST_APK)
    digest = hashlib.sha256(DEST_APK.read_bytes()).hexdigest()
    print(f"\nAPK 已生成：{DEST_APK}")
    print(f"大小：{DEST_APK.stat().st_size / 1024:.1f} KB")
    print(f"SHA-256：{digest}")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        sys.exit(exc.returncode)
