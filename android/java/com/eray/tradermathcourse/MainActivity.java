package com.eray.tradermathcourse;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** One full-screen page. Everything it shows lies inside the app; nothing is loaded from the internet. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html";
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(100);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setBlockNetworkLoads(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Bars(), "TMAndroid");
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(START);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    /** Back closes the outline, then goes one page back, then leaves the app. */
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.tmBack && tmBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String done) {
                if ("true".equals(done)) return;
                if (web.canGoBack()) web.goBack(); else finish();
            }
        });
    }

    private class Files extends WebViewClient {
        private final Map<String, String> types = new HashMap<String, String>();
        Files() { types.put("html", "text/html"); types.put("js", "text/javascript"); types.put("css", "text/css"); types.put("woff2", "font/woff2"); types.put("svg", "image/svg+xml"); }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) {
                String p = r.getUrl().getPath(); if (p == null || p.length() < 2) p = "/index.html";
                String ext = p.substring(p.lastIndexOf('.') + 1), type = types.get(ext);
                try { if (type != null && !p.contains("..")) return new WebResourceResponse(type, ext.equals("woff2") ? null : "utf-8", getAssets().open("www" + p)); } catch (IOException e) { /* not part of the app */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
        }
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
    }

    private class Bars {
        /** the bars of the phone follow the theme chosen in the app */
        @JavascriptInterface public void bars(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int c = Color.parseColor(dark ? "#1A2431" : "#FFFFFF"); getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c);
                    View d = getWindow().getDecorView(); int f = d.getSystemUiVisibility(), light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10;
                    d.setSystemUiVisibility(dark ? f & ~light : f | light);
                }
            });
        }
    }
}
