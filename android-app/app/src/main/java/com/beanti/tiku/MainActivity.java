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
import android.os.Bundle;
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

import org.json.JSONObject;

import java.io.IOException;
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

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        syncPrefs = getSharedPreferences("beanti_sync", Context.MODE_PRIVATE);
        davExecutor = Executors.newCachedThreadPool();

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
    }

    @Override
    protected void onDestroy() {
        if (davExecutor != null) davExecutor.shutdownNow();
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidApp");
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
