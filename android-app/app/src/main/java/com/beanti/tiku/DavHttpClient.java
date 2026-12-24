package com.beanti.tiku;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSession;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/**
 * 轻量 HTTPS HTTP/1.1 客户端：支持 MKCOL / PROPFIND 等非标准 WebDAV 方法。
 * 使用系统 CA 信任库、HTTPS 主机名校验，连接固定 Connection: close 简化读取。
 */
final class DavHttpClient {
    private DavHttpClient() {}

    static final class Response {
        final int status;
        final String etag;
        final String body;

        Response(int status, String etag, String body) {
            this.status = status;
            this.etag = etag;
            this.body = body;
        }
    }

    static Response execute(String method, String urlString, String basicAuth,
                            String body, String etag) throws Exception {
        return executeInternal(method, urlString, basicAuth, body, etag, false);
    }

    // package-private 供本机 JVM 自测明文回环服务使用；正式调用恒为 allowPlainHttp=false
    static Response executeInternal(String method, String urlString, String basicAuth,
                                    String body, String etag, boolean allowPlainHttp) throws Exception {
        URL url = new URL(urlString);
        boolean tls = "https".equalsIgnoreCase(url.getProtocol());
        if (!tls && !(allowPlainHttp && "http".equalsIgnoreCase(url.getProtocol()))) {
            throw new IOException("仅允许 https:// WebDAV 地址");
        }
        String host = url.getHost();
        if (host == null || host.isEmpty()) throw new IOException("WebDAV 地址缺少主机名");
        int port = url.getPort() != -1 ? url.getPort() : (tls ? 443 : 80);
        String path = url.getFile().isEmpty() ? "/" : url.getFile();

        byte[] payload = body != null ? body.getBytes(StandardCharsets.UTF_8) : new byte[0];
        StringBuilder head = new StringBuilder();
        head.append(method).append(' ').append(path).append(" HTTP/1.1\r\n");
        head.append("Host: ").append(port == (tls ? 443 : 80) ? host : host + ":" + port).append("\r\n");
        head.append("User-Agent: Beanti-Android/1.1\r\n");
        head.append("Accept: application/json, application/xml, */*\r\n");
        if (basicAuth != null && !basicAuth.isEmpty()) head.append("Authorization: ").append(basicAuth).append("\r\n");
        if ("PROPFIND".equals(method)) {
            head.append("Depth: 0\r\nContent-Type: application/xml; charset=utf-8\r\n");
        } else if ("PUT".equals(method)) {
            head.append("Content-Type: application/json; charset=utf-8\r\n");
            if (etag != null && !etag.isEmpty()) head.append("If-Match: ").append(etag).append("\r\n");
            else head.append("If-None-Match: *\r\n");
        }
        if (payload.length > 0 || "PUT".equals(method)) {
            head.append("Content-Length: ").append(payload.length).append("\r\n");
        }
        head.append("Connection: close\r\n\r\n");

        Socket raw = new Socket();
        SSLSocket ssl = null;
        try {
            raw.connect(new InetSocketAddress(host, port), 15000);
            raw.setSoTimeout(25000);
            InputStream in;
            OutputStream out;
            if (tls) {
                SSLSocketFactory factory = (SSLSocketFactory) SSLContext.getDefault().getSocketFactory();
                ssl = (SSLSocket) factory.createSocket(raw, host, port, true);
                ssl.setSoTimeout(25000);
                SSLParameters params = ssl.getSSLParameters();
                params.setEndpointIdentificationAlgorithm("HTTPS");
                ssl.setSSLParameters(params);
                ssl.startHandshake();
                SSLSession session = ssl.getSession();
                if (!HttpsURLConnection.getDefaultHostnameVerifier().verify(host, session)) {
                    throw new IOException("WebDAV 服务器证书主机名不匹配");
                }
                in = ssl.getInputStream();
                out = ssl.getOutputStream();
            } else {
                in = raw.getInputStream();
                out = raw.getOutputStream();
            }

            out.write(head.toString().getBytes(StandardCharsets.ISO_8859_1));
            if (payload.length > 0) out.write(payload);
            out.flush();

            int status;
            Map<String, String> headers;
            while (true) {
                String statusLine = readLine(in);
                if (statusLine == null || statusLine.isEmpty()) throw new IOException("服务器返回了空响应");
                String[] parts = statusLine.split(" ", 3);
                if (parts.length < 2) throw new IOException("无效的 HTTP 状态行: " + statusLine);
                status = Integer.parseInt(parts[1]);
                headers = readHeaders(in);
                if (status < 100 || status >= 200) break; // 跳过 100 Continue 等信息响应
            }

            String etagOut = headers.getOrDefault("etag", "");
            byte[] respBytes = readBody(in, status, headers);
            return new Response(status, etagOut, new String(respBytes, StandardCharsets.UTF_8));
        } finally {
            if (ssl != null) { try { ssl.close(); } catch (IOException ignored) {} }
            try { raw.close(); } catch (IOException ignored) {}
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream line = new ByteArrayOutputStream();
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') break;
            if (b != '\r') line.write(b);
            if (line.size() > 65536) throw new IOException("HTTP 响应头过长");
        }
        if (b == -1 && line.size() == 0) return null;
        return new String(line.toByteArray(), StandardCharsets.ISO_8859_1);
    }

    private static Map<String, String> readHeaders(InputStream in) throws IOException {
        Map<String, String> map = new HashMap<>();
        String line;
        while ((line = readLine(in)) != null && !line.isEmpty()) {
            int colon = line.indexOf(':');
            if (colon > 0) {
                map.put(line.substring(0, colon).trim().toLowerCase(Locale.ROOT),
                        line.substring(colon + 1).trim());
            }
        }
        return map;
    }

    private static byte[] readBody(InputStream in, int status, Map<String, String> headers) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (status == 204 || status == 205 || status == 304) return new byte[0];

        String transfer = headers.getOrDefault("transfer-encoding", "").toLowerCase(Locale.ROOT);
        if (transfer.contains("chunked")) {
            while (true) {
                String sizeLine = readLine(in);
                if (sizeLine == null) throw new IOException("分块响应意外结束");
                String hex = sizeLine.split(";", 2)[0].trim();
                int size;
                try { size = Integer.parseInt(hex, 16); }
                catch (NumberFormatException e) { throw new IOException("无效的分块大小"); }
                if (size == 0) {
                    String trailer;
                    while ((trailer = readLine(in)) != null && !trailer.isEmpty()) { /* skip trailers */ }
                    break;
                }
                byte[] chunk = readExact(in, size);
                out.write(chunk);
                readLine(in); // CRLF after chunk
                if (out.size() > 16 * 1024 * 1024) throw new IOException("同步文件过大");
            }
            return out.toByteArray();
        }

        String length = headers.get("content-length");
        if (length != null) {
            long n = Long.parseLong(length.trim());
            if (n < 0 || n > 16 * 1024 * 1024) throw new IOException("响应大小异常");
            return readExact(in, (int) n);
        }

        byte[] buf = new byte[8192];
        int count;
        while ((count = in.read(buf)) != -1) {
            out.write(buf, 0, count);
            if (out.size() > 16 * 1024 * 1024) throw new IOException("响应过大");
        }
        return out.toByteArray();
    }

    private static byte[] readExact(InputStream in, int size) throws IOException {
        byte[] data = new byte[size];
        int offset = 0;
        while (offset < size) {
            int n = in.read(data, offset, size - offset);
            if (n < 0) throw new IOException("HTTP 响应内容不完整");
            offset += n;
        }
        return data;
    }
}
