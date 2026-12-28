package com.beanti.tiku;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

public class MainActivity extends Activity {
    private static final String START_URL = "file:///android_asset/index.html";
    private static final int REQ_PICK_BACKUP = 1001;
    private static final int REQ_SAVE_BACKUP = 1002;

    private WebView webView;
    private FrameLayout rootView;
    private ValueCallback<Uri[]> filePathCallback;
    private byte[] pendingExport;
    private boolean darkTheme = false;
    private long lastBackPressedAt = 0L;
    private SharedPreferences syncPrefs;
    private ExecutorService davExecutor;
    private ExecutorService apkExecutor;
    private volatile String pendingInstallFile = null;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        syncPrefs = getSharedPreferences("beanti_sync", Context.MODE_PRIVATE);
        davExecutor = Executors.newCachedThreadPool();
        apkExecutor = Executors.newSingleThreadExecutor();

        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);

        rootView = new FrameLayout(this);
        rootView.setBackgroundColor(Color.rgb(246, 247, 251));
        rootView.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(
                    0,
                    insets.getSystemWindowInsetTop(),
                    0,
                    insets.getSystemWindowInsetBottom()
            );
            return insets;
        });
        setContentView(rootView, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(246, 247, 251));
        rootView.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        WebView.setWebContentsDebuggingEnabled(false);

        webView.addJavascriptInterface(new AppBridge(), "AndroidApp");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String url = uri.toString();
                if (url.startsWith("file:///android_asset/") || url.startsWith("about:")) {
                    return false;
                }
                if ("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (ActivityNotFoundException e) {
                        Toast.makeText(MainActivity.this, "未找到可打开链接的应用", Toast.LENGTH_SHORT).show();
                    }
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams fileChooserParams) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES,
                        new String[]{"application/json", "text/plain", "text/*"});
                try {
                    startActivityForResult(intent, REQ_PICK_BACKUP);
                } catch (ActivityNotFoundException e) {
                    Intent fallback = new Intent(Intent.ACTION_GET_CONTENT);
                    fallback.addCategory(Intent.CATEGORY_OPENABLE);
                    fallback.setType("*/*");
                    try {
                        startActivityForResult(fallback, REQ_PICK_BACKUP);
                    } catch (ActivityNotFoundException ex) {
                        Toast.makeText(MainActivity.this, "未找到文件管理器", Toast.LENGTH_SHORT).show();
                        if (filePathCallback != null) {
                            filePathCallback.onReceiveValue(null);
                            filePathCallback = null;
                        }
                        return false;
                    }
                }
                return true;
            }
        });

        applySystemBars();
        rootView.requestApplyInsets();
        webView.loadUrl(START_URL);
    }

    private void applySystemBars() {
        Window window = getWindow();
        int statusColor = darkTheme ? Color.rgb(15, 20, 32) : Color.rgb(246, 247, 251);
        int navColor = darkTheme ? Color.rgb(15, 20, 32) : Color.rgb(255, 255, 255);
        window.setStatusBarColor(statusColor);
        window.setNavigationBarColor(navColor);
        rootView.setBackgroundColor(statusColor);
        if (webView != null) webView.setBackgroundColor(statusColor);

        int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
        if (!darkTheme) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        window.getDecorView().setSystemUiVisibility(flags);
    }

    private final class AppBridge {
        @JavascriptInterface
        public void onThemeChanged(boolean isDark) {
            runOnUiThread(() -> {
                darkTheme = isDark;
                applySystemBars();
            });
        }

        @JavascriptInterface
        public void saveBackup(String suggestedName, String base64Text) {
            try {
                pendingExport = Base64.decode(base64Text, Base64.NO_WRAP);
            } catch (IllegalArgumentException e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "备份数据生成失败，请重试", Toast.LENGTH_LONG).show());
                return;
            }
            String safeName = (suggestedName == null || suggestedName.trim().isEmpty())
                    ? "beanti-backup.json"
                    : suggestedName.replaceAll("[\\\\/:*?\"<>|]", "_");
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, safeName);
                try {
                    startActivityForResult(intent, REQ_SAVE_BACKUP);
                } catch (ActivityNotFoundException e) {
                    Intent fallback = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    fallback.addCategory(Intent.CATEGORY_OPENABLE);
                    fallback.setType("*/*");
                    fallback.putExtra(Intent.EXTRA_TITLE, safeName);
                    try {
                        startActivityForResult(fallback, REQ_SAVE_BACKUP);
                    } catch (ActivityNotFoundException ex) {
                        Toast.makeText(MainActivity.this, "未找到文件管理器，无法导出",
                                Toast.LENGTH_LONG).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public String syncSaveCredentials(String serverUrl, String username, String password) {
            try {
                String server = serverUrl == null ? "" : serverUrl.trim();
                URL parsed = new URL(server);
                if (!"https".equalsIgnoreCase(parsed.getProtocol())) {
                    throw new IOException("WebDAV 地址必须使用 https://");
                }
                String user = username == null ? "" : username.trim();
                if (user.isEmpty()) throw new IOException("请填写坚果云账号");

                String oldPassCipher = syncPrefs.getString("password", "");
                String passCipher;
                if (password != null && !password.isEmpty()) {
                    passCipher = encryptSecret(password);
                } else {
                    String oldUser = syncPrefs.getString("username", "");
                    String oldServer = syncPrefs.getString("serverUrl", "");
                    if (oldPassCipher.isEmpty() || !user.equals(oldUser) || !server.equals(oldServer)) {
                        throw new IOException("首次设置或更换账号/地址时，请输入坚果云应用密码");
                    }
                    passCipher = oldPassCipher;
                }
                syncPrefs.edit()
                        .putString("serverUrl", server)
                        .putString("username", user)
                        .putString("password", passCipher)
                        .apply();
                return "{\"ok\":true}";
            } catch (Exception e) {
                try {
                    return "{\"ok\":false,\"message\":" + JSONObject.quote(String.valueOf(e.getMessage())) + "}";
                } catch (Exception ignored) {
                    return "{\"ok\":false,\"message\":\"密码保存失败\"}";
                }
            }
        }

        @JavascriptInterface
        public String syncGetCredentialMeta() {
            try {
                String cipher = syncPrefs.getString("password", "");
                boolean hasPassword = cipher != null && !cipher.isEmpty() && !decryptSecret(cipher).isEmpty();
                JSONObject obj = new JSONObject();
                obj.put("serverUrl", syncPrefs.getString("serverUrl", "https://dav.jianguoyun.com/dav/"));
                obj.put("username", syncPrefs.getString("username", ""));
                obj.put("hasPassword", hasPassword);
                return obj.toString();
            } catch (Exception e) {
                return "{\"serverUrl\":\"https://dav.jianguoyun.com/dav/\",\"username\":\"\",\"hasPassword\":false}";
            }
        }

        @JavascriptInterface
        public void syncClearCredentials() {
            syncPrefs.edit().clear().apply();
        }

        @JavascriptInterface
        public void webdavRequest(String requestId, String method, String url, String body, String etag) {
            performWebDav(requestId, method, url, body, etag);
        }

        @JavascriptInterface
        public String getAppInfo() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                long code = android.os.Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
                JSONObject obj = new JSONObject();
                obj.put("versionName", pi.versionName == null ? "" : pi.versionName);
                obj.put("versionCode", code);
                return obj.toString();
            } catch (Exception e) {
                return "{\"versionName\":\"\",\"versionCode\":0}";
            }
        }

        @JavascriptInterface
        public void checkLatestRelease() {
            performCheckLatestRelease();
        }

        @JavascriptInterface
        public void downloadApk(String url, String tag, String expectedSize) {
            performApkDownload(url, tag, expectedSize);
        }

        @JavascriptInterface
        public void installApk(String fileName) {
            runOnUiThread(() -> requestInstallApk(fileName));
        }

        @JavascriptInterface
        public void openExternal(String url) {
            if (url == null || !url.toLowerCase(Locale.ROOT).startsWith("https://")) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "未找到可打开链接的浏览器", Toast.LENGTH_LONG).show();
                }
            });
        }
    }

    private void emitApkEvent(JSONObject obj) {
        final String script = "window.__beantiApkDownloadCallback(" + JSONObject.quote(obj.toString()) + ");";
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    private void performApkDownload(String urlString, String tag, String expectedSizeStr) {
        apkExecutor.execute(() -> {
            HttpURLConnection conn = null;
            File dir = new File(getFilesDir(), "updates");
            String cleanTag = (tag == null ? "latest" : tag).replaceAll("[^A-Za-z0-9._-]", "");
            if (cleanTag.isEmpty()) cleanTag = "latest";
            String targetName = "update-" + cleanTag + ".apk";
            File partFile = new File(dir, targetName + ".part");
            File finalFile = new File(dir, targetName);
            long expectedSize = 0L;
            try { expectedSize = Long.parseLong(String.valueOf(expectedSizeStr).trim()); } catch (Exception ignored) { }

            try {
                if (urlString == null || !urlString.startsWith("https://github.com/")) {
                    throw new IOException("下载地址不在允许的 GitHub 发布页范围内");
                }
                if (!dir.exists() && !dir.mkdirs()) throw new IOException("无法创建更新缓存目录");
                try { if (partFile.exists()) partFile.delete(); } catch (Exception ignored) { }

                String currentUrl = urlString;
                boolean connected = false;
                long total = 0L;
                for (int hop = 0; hop <= 5; hop++) {
                    if (conn != null) conn.disconnect();
                    conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestMethod("GET");
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "Beanti-Android-Updater");
                    int code = conn.getResponseCode();
                    if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        if (loc == null || loc.isEmpty()) throw new IOException("下载重定向地址为空");
                        currentUrl = new URL(new URL(currentUrl), loc).toString();
                        if (!currentUrl.startsWith("https://")) throw new IOException("下载重定向到了非 https 地址");
                        continue;
                    }
                    if (code != 200) throw new IOException("下载更新包失败（HTTP " + code + "）");
                    total = conn.getContentLengthLong();
                    if (total <= 0) total = expectedSize;
                    connected = true;
                    break;
                }
                if (!connected || conn == null) throw new IOException("下载重定向次数过多");

                JSONObject startEv = new JSONObject();
                startEv.put("state", "progress");
                startEv.put("percent", 0);
                startEv.put("received", 0);
                startEv.put("total", total);
                emitApkEvent(startEv);

                long received = 0L;
                long lastEmit = 0L;
                byte[] buf = new byte[32768];
                try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(partFile)) {
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        out.write(buf, 0, n);
                        received += n;
                        long now = System.currentTimeMillis();
                        if (now - lastEmit >= 400) {
                            lastEmit = now;
                            int pct = total > 0 ? (int) Math.min(99, received * 100L / total) : 0;
                            JSONObject ev = new JSONObject();
                            ev.put("state", "progress");
                            ev.put("percent", pct);
                            ev.put("received", received);
                            ev.put("total", total);
                            emitApkEvent(ev);
                        }
                    }
                    out.flush();
                }
                if (total > 0 && received != total) {
                    throw new IOException("下载不完整（" + (received / 1048576) + " MB / " + (total / 1048576) + " MB）");
                }
                if (finalFile.exists() && !finalFile.delete()) {
                    throw new IOException("旧更新包被占用，无法替换");
                }
                if (!partFile.renameTo(finalFile)) {
                    throw new IOException("保存更新包失败");
                }
                // 清理旧版本 APK 缓存，避免堆积
                File[] files = dir.listFiles();
                if (files != null) {
                    for (File f : files) {
                        if (f != null && f.isFile() && !f.getName().equals(finalFile.getName())) {
                            try { f.delete(); } catch (Exception ignored) { }
                        }
                    }
                }

                JSONObject doneEv = new JSONObject();
                doneEv.put("state", "done");
                doneEv.put("percent", 100);
                doneEv.put("fileName", finalFile.getName());
                doneEv.put("size", finalFile.length());
                emitApkEvent(doneEv);
            } catch (Exception e) {
                try { if (partFile.exists()) partFile.delete(); } catch (Exception ignored) { }
                try {
                    JSONObject errEv = new JSONObject();
                    errEv.put("state", "error");
                    String msg = e.getMessage() == null ? String.valueOf(e) : e.getMessage();
                    errEv.put("error", msg.contains("timeout") || e instanceof java.net.SocketTimeoutException ? "下载超时，请检查网络后重试" : msg);
                    emitApkEvent(errEv);
                } catch (Exception ignored) { }
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    private void requestInstallApk(String fileName) {
        if (fileName == null || !fileName.matches("[A-Za-z0-9._-]+\\.apk")) {
            Toast.makeText(this, "更新包文件名无效", Toast.LENGTH_SHORT).show();
            return;
        }
        File file = new File(new File(getFilesDir(), "updates"), fileName);
        if (!file.isFile()) {
            Toast.makeText(this, "未找到已下载的安装包，请重新下载", Toast.LENGTH_LONG).show();
            try {
                JSONObject ev = new JSONObject();
                ev.put("state", "missing");
                emitApkEvent(ev);
            } catch (Exception ignored) { }
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            pendingInstallFile = fileName;
            try {
                JSONObject ev = new JSONObject();
                ev.put("state", "need-permission");
                emitApkEvent(ev);
            } catch (Exception ignored) { }
            Toast.makeText(this, "请在系统设置中允许「安装未知应用」，返回后会自动继续安装", Toast.LENGTH_LONG).show();
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())));
            } catch (ActivityNotFoundException e) {
                startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));
            }
            return;
        }
        launchSystemInstaller(fileName);
    }

    private void launchSystemInstaller(String fileName) {
        Uri uri = new Uri.Builder().scheme("content")
                .authority("com.beanti.tiku.apkprovider")
                .appendPath(fileName).build();
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            try {
                Intent alt = new Intent(Intent.ACTION_INSTALL_PACKAGE, uri);
                alt.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(alt);
            } catch (Exception ex) {
                Toast.makeText(this, "无法调起系统安装器：" + ex.getMessage(), Toast.LENGTH_LONG).show();
            }
        }
        try {
            JSONObject ev = new JSONObject();
            ev.put("state", "installing");
            emitApkEvent(ev);
        } catch (Exception ignored) { }
    }

    private void performCheckLatestRelease() {
        davExecutor.execute(() -> {
            String jsonResult;
            HttpURLConnection conn = null;
            try {
                URL target = new URL("https://api.github.com/repos/Rewmington/EndTerm202612/releases/latest");
                conn = (HttpURLConnection) target.openConnection();
                conn.setRequestMethod("GET");
                conn.setRequestProperty("Accept", "application/vnd.github+json");
                conn.setRequestProperty("User-Agent", "Beanti-Android-Updater");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);

                int status = conn.getResponseCode();
                JSONObject result = new JSONObject();
                if (status == 403 || status == 429) {
                    result.put("ok", false);
                    result.put("error", "GitHub 接口访问过于频繁，请稍后再试，或直接打开发布页查看");
                } else if (status < 200 || status >= 300) {
                    result.put("ok", false);
                    result.put("error", "获取最新版本失败（HTTP " + status + "），请稍后重试");
                } else {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = reader.readLine()) != null) sb.append(line).append('\n');
                    }
                    JSONObject data = new JSONObject(sb.toString());
                    String tag = data.optString("tag_name", "");
                    if (tag.isEmpty()) {
                        result.put("ok", false);
                        result.put("error", "暂未找到正式发布的版本信息");
                    } else {
                        result.put("ok", true);
                        result.put("tagName", tag);
                        result.put("htmlUrl", data.optString("html_url", "https://github.com/Rewmington/EndTerm202612/releases/latest"));
                        result.put("publishedAt", data.optString("published_at", ""));
                        result.put("body", data.optString("body", ""));
                        JSONArray assetsIn = data.optJSONArray("assets");
                        JSONArray assetsOut = new JSONArray();
                        if (assetsIn != null) {
                            for (int i = 0; i < assetsIn.length(); i++) {
                                JSONObject a = assetsIn.optJSONObject(i);
                                if (a == null) continue;
                                String dlUrl = a.optString("browser_download_url", "");
                                if (dlUrl.isEmpty()) continue;
                                JSONObject item = new JSONObject();
                                item.put("name", a.optString("name", ""));
                                item.put("size", a.optLong("size", 0));
                                item.put("url", dlUrl);
                                assetsOut.put(item);
                            }
                        }
                        result.put("assets", assetsOut);
                    }
                }
                jsonResult = result.toString();
            } catch (Exception e) {
                try {
                    JSONObject err = new JSONObject();
                    err.put("ok", false);
                    String msg = String.valueOf(e.getMessage() == null ? "网络连接异常，请检查网络后重试" : e.getMessage());
                    if (e instanceof java.net.SocketTimeoutException) msg = "检查更新超时，请检查网络连接后重试";
                    err.put("error", "网络请求失败：" + msg);
                    jsonResult = err.toString();
                } catch (Exception ignored) {
                    jsonResult = "{\"ok\":false,\"error\":\"网络请求失败，请稍后重试\"}";
                }
            } finally {
                if (conn != null) conn.disconnect();
            }
            final String script = "window.__beantiUpdateCallback(" + JSONObject.quote(jsonResult) + ");";
            runOnUiThread(() -> {
                if (webView != null) webView.evaluateJavascript(script, null);
            });
        });
    }

    private SecretKey getOrCreateSyncKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance("AndroidKeyStore");
        keyStore.load(null);
        String alias = "beanti_sync_password_key";
        if (!keyStore.containsAlias(alias)) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(alias,
                    KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256)
                    .build());
            generator.generateKey();
        }
        return (SecretKey) keyStore.getKey(alias, null);
    }

    private String encryptSecret(String plain) throws Exception {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateSyncKey());
        byte[] encrypted = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
        return Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(encrypted, Base64.NO_WRAP);
    }

    private String decryptSecret(String stored) throws Exception {
        if (stored == null || stored.isEmpty()) return "";
        String[] parts = stored.split(":", 2);
        if (parts.length != 2) return "";
        byte[] iv = Base64.decode(parts[0], Base64.NO_WRAP);
        byte[] encrypted = Base64.decode(parts[1], Base64.NO_WRAP);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, getOrCreateSyncKey(), new GCMParameterSpec(128, iv));
        return new String(cipher.doFinal(encrypted), StandardCharsets.UTF_8);
    }

    private void performWebDav(String requestId, String method, String urlString, String body, String etag) {
        davExecutor.execute(() -> {
            int status = 0;
            String responseBody = "";
            String responseEtag = "";
            try {
                String m = method.toUpperCase(Locale.ROOT);
                if (!m.equals("GET") && !m.equals("PUT") && !m.equals("MKCOL") && !m.equals("PROPFIND")) {
                    throw new IOException("不支持的 WebDAV 请求方法");
                }
                URL target = new URL(urlString);
                if (!"https".equalsIgnoreCase(target.getProtocol())) throw new IOException("仅允许 https WebDAV 请求");

                String savedServer = syncPrefs.getString("serverUrl", "https://dav.jianguoyun.com/dav/");
                URL base = new URL(savedServer);
                String basePath = base.getPath().replaceAll("/+$", "");
                if (!target.getHost().equalsIgnoreCase(base.getHost()) || target.getPort() != base.getPort()
                        || !target.getPath().startsWith(basePath)) {
                    throw new IOException("WebDAV 请求地址不在已配置的坚果云路径内");
                }

                String username = syncPrefs.getString("username", "");
                String password = decryptSecret(syncPrefs.getString("password", ""));
                if (username.isEmpty() || password.isEmpty()) throw new IOException("请先保存坚果云账号和应用密码");

                String auth = "Basic " + Base64.encodeToString(
                        (username + ":" + password).getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
                DavHttpClient.Response res = DavHttpClient.execute(m, urlString, auth, body, etag);
                status = res.status;
                responseEtag = res.etag;
                responseBody = res.body;
            } catch (Exception e) {
                if (status == 0) status = -1;
                responseBody = String.valueOf(e.getMessage() == null ? e : e.getMessage());
            }

            String script = "window.__beantiWebDavCallback("
                    + JSONObject.quote(requestId) + "," + status + ","
                    + JSONObject.quote(responseEtag == null ? "" : responseEtag) + ","
                    + JSONObject.quote(responseBody == null ? "" : responseBody) + ");";
            runOnUiThread(() -> {
                if (webView != null) webView.evaluateJavascript(script, null);
            });
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK_BACKUP) {
            if (filePathCallback != null) {
                Uri[] result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
                filePathCallback.onReceiveValue(result);
                filePathCallback = null;
            }
            return;
        }
        if (requestCode == REQ_SAVE_BACKUP) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingExport != null) {
                Uri uri = data.getData();
                byte[] payload = pendingExport;
                pendingExport = null;
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException("Output stream is null");
                    out.write(payload);
                    out.flush();
                    Toast.makeText(this, "备份已保存到所选位置", Toast.LENGTH_LONG).show();
                } catch (IOException | SecurityException e) {
                    Toast.makeText(this, "保存失败：" + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            } else {
                pendingExport = null;
            }
        }
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        String script = "(function(){try{"
                + "var fp=document.getElementById('fontPop');"
                + "if(fp&&fp.classList.contains('show')){document.getElementById('fontBtn').click();return 'handled';}"
                + "var mr=document.getElementById('modalRoot');"
                + "if(mr&&mr.classList.contains('show')){var cb=mr.querySelector('[data-act=\"close-modal\"]');if(cb)cb.click();return 'handled';}"
                + "var sb=document.getElementById('sidebar');"
                + "if(sb&&sb.classList.contains('open')){document.getElementById('overlay').click();return 'handled';}"
                + "var h=location.hash||'';"
                + "if(h&&h!=='#/'&&h!=='#'){var home=document.querySelector('#sidebar [data-act=\"nav\"][data-view=\"dashboard\"]');if(home){home.click();return 'handled';}}"
                + "return 'root';}catch(e){return 'root';}})()";
        webView.evaluateJavascript(script, value -> {
            if (value != null && value.contains("handled")) {
                lastBackPressedAt = 0L;
                return;
            }
            long now = System.currentTimeMillis();
            if (now - lastBackPressedAt < 2000L) {
                finish();
            } else {
                lastBackPressedAt = now;
                Toast.makeText(MainActivity.this, "再按一次退出背题助手", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        if (pendingInstallFile != null) {
            String f = pendingInstallFile;
            if (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls()) {
                pendingInstallFile = null;
                launchSystemInstaller(f);
            }
        }
    }

    @Override
    protected void onDestroy() {
        if (davExecutor != null) davExecutor.shutdownNow();
        if (apkExecutor != null) apkExecutor.shutdownNow();
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidApp");
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
