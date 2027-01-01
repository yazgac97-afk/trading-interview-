package com.eray.quantumfromzero;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.view.PixelCopy;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputConnectionWrapper;
import android.view.inputmethod.InputContentInfo;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;
import org.json.JSONObject;

/** One full-screen page. The lessons lie inside the app; only the AI talks to the internet. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html";
    private static final int PICK = 1, LISTEN = 2;
    private WebView web;
    private ValueCallback<Uri[]> picked;
    private String listening;
    private TextToSpeech voice;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new Page(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setTextZoom(100);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false);
        web.setWebChromeClient(new Chooser());
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Phone(), "TMAndroid");
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(START);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { if (voice != null) voice.shutdown(); web.destroy(); super.onDestroy(); }

    /** Back closes the top window, the AI or the menu, then goes one page back, then leaves the app. */
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.tmBack && tmBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String done) {
                if ("true".equals(done)) return;
                if (web.canGoBack()) web.goBack(); else finish();
            }
        });
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == PICK && picked != null) {
            ClipData many = data == null || result != RESULT_OK ? null : data.getClipData(); Uri[] l = null;
            if (many != null && many.getItemCount() > 0) { l = new Uri[many.getItemCount()]; for (int i = 0; i < l.length; i++) l[i] = many.getItemAt(i).getUri(); }
            picked.onReceiveValue(l != null ? l : WebChromeClient.FileChooserParams.parseResult(result, data)); picked = null;
        }
        if (code == LISTEN && listening != null) {
            ArrayList<String> l = data == null ? null : data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            answer(listening, true, l == null || l.isEmpty() ? "" : l.get(0)); listening = null;
        }
    }

    private void answer(final String id, final boolean ok, final String v) {
        runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript("window.tmNative && tmNative(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(v == null ? "" : v) + ")", null); } });
    }

    /** pictures for the AI */
    private static String url(Bitmap b) {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); b.compress(Bitmap.CompressFormat.PNG, 100, o); String type = "png";
        if (o.size() > 3000000) { o.reset(); b.compress(Bitmap.CompressFormat.JPEG, 90, o); type = "jpeg"; }
        return "data:image/" + type + ";base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }
    /** a picture another app offers, at most about 2000 pixels long; null when it is none */
    private String load(Uri u) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; InputStream i = getContentResolver().openInputStream(u); BitmapFactory.decodeStream(i, null, o); i.close();
            if (o.outWidth <= 0) return null;
            int n = 1; while (Math.max(o.outWidth, o.outHeight) / (n * 2) >= 1568) n *= 2;
            o = new BitmapFactory.Options(); o.inSampleSize = n; i = getContentResolver().openInputStream(u); Bitmap b = BitmapFactory.decodeStream(i, null, o); i.close(); return b == null ? null : url(b);
        } catch (Exception e) { return null; }
    }

    /** The page, which also takes pictures straight from the keyboard (its clipboard shows the latest screenshots). */
    private class Page extends WebView {
        Page(Context c) { super(c); }
        @Override public InputConnection onCreateInputConnection(EditorInfo info) {
            InputConnection in = super.onCreateInputConnection(info); if (in == null) return null;
            try { EditorInfo.class.getField("contentMimeTypes").set(info, new String[] { "image/*" }); } catch (Exception e) { return in; }
            return new InputConnectionWrapper(in, true) {
                public boolean commitContent(final InputContentInfo c, final int flags, Bundle o) {
                    new Thread(new Runnable() { @Override public void run() {
                        String u = null; try { if ((flags & 1) != 0) c.requestPermission(); u = load(c.getContentUri()); c.releasePermission(); } catch (Exception e) { /* the keyboard took it back */ }
                        final String v = u; if (v != null) runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript("window.tmPicture && tmPicture(" + JSONObject.quote(v) + ")", null); } });
                    } }).start();
                    return true;
                }
            };
        }
    }

    private class Chooser extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (picked != null) picked.onReceiveValue(null);
            picked = cb;
            try { Intent i = p.createIntent(); if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true); startActivityForResult(i, PICK); return true; } catch (Exception e) { picked = null; return false; }
        }
    }

    private class Files extends WebViewClient {
        private final Map<String, String> types = new HashMap<String, String>();
        Files() { types.put("html", "text/html"); types.put("js", "text/javascript"); types.put("css", "text/css"); types.put("woff2", "font/woff2"); types.put("svg", "image/svg+xml"); types.put("webp", "image/webp"); types.put("png", "image/png"); }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) {
                String p = r.getUrl().getPath(); if (p == null || p.length() < 2) p = "/index.html";
                String ext = p.substring(p.lastIndexOf('.') + 1), type = types.get(ext);
                try { if (type != null && !p.contains("..")) return new WebResourceResponse(type, ext.equals("woff2") ? null : "utf-8", getAssets().open("www" + p)); } catch (IOException e) { /* not part of the app */ }
            } else if ("https".equals(r.getUrl().getScheme()) && !r.isForMainFrame()) return null;
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
        }
        /** a link to a web page opens in the browser, never in here */
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            if ("https".equals(r.getUrl().getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* no browser */ }
            return true;
        }
    }

    /** What the page may ask of the phone. */
    private class Phone {
        /** the bars of the phone are black like the menus */
        @JavascriptInterface public void bars(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int c = Color.parseColor("#131317"); getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c);
                    View d = getWindow().getDecorView(); d.setSystemUiVisibility(d.getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10));
                }
            });
        }

        /** the bars follow the theme of the page: its colour, and dark signs on a light bar */
        @JavascriptInterface public void look(final String color, final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int c; try { c = Color.parseColor(color); } catch (Exception e) { return; }
                    getWindow().setStatusBarColor(c); getWindow().setNavigationBarColor(c); web.setBackgroundColor(c);
                    View d = getWindow().getDecorView(); int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10, v = d.getSystemUiVisibility(); d.setSystemUiVisibility(dark ? v & ~light : v | light);
                }
            });
        }

        // the key for the AI: encrypted with a key that never leaves this phone's own key store
        private SharedPreferences prefs() { return getSharedPreferences("secret", MODE_PRIVATE); }
        private SecretKey key() throws Exception {
            KeyStore k = KeyStore.getInstance("AndroidKeyStore"); k.load(null);
            if (!k.containsAlias("qz")) {
                KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
                g.init(new KeyGenParameterSpec.Builder("qz", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build()); g.generateKey();
            }
            return (SecretKey) k.getKey("qz", null);
        }
        @JavascriptInterface public String secret(String name) {
            try {
                String[] v = prefs().getString(name, "").split(":"); if (v.length != 2) return "";
                Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, Base64.decode(v[0], Base64.NO_WRAP)));
                return new String(c.doFinal(Base64.decode(v[1], Base64.NO_WRAP)), "UTF-8");
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void setSecret(String name, String value) {
            try {
                if (value == null || value.isEmpty()) { prefs().edit().remove(name).apply(); return; }
                Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, key());
                prefs().edit().putString(name, Base64.encodeToString(c.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(c.doFinal(value.getBytes("UTF-8")), Base64.NO_WRAP)).apply();
            } catch (Exception e) { /* it has to be typed again next time */ }
        }

        private ClipboardManager clip() { return (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE); }
        @JavascriptInterface public void copy(final String text, final String html) {
            runOnUiThread(new Runnable() { @Override public void run() { clip().setPrimaryClip(html.isEmpty() ? ClipData.newPlainText("Quantum from Zero", text) : ClipData.newHtmlText("Quantum from Zero", text, html)); } });
        }
        @JavascriptInterface public String paste() {
            try { ClipData d = clip().getPrimaryClip(); return d == null || d.getItemCount() == 0 ? "" : String.valueOf(d.getItemAt(0).coerceToText(MainActivity.this)); } catch (Exception e) { return ""; }
        }

        /** every picture on the clipboard, as a list */
        @JavascriptInterface public void pictures(String id) {
            JSONArray l = new JSONArray();
            try { ClipData d = clip().getPrimaryClip(); for (int i = 0; d != null && i < d.getItemCount(); i++) { Uri u = d.getItemAt(i).getUri(); String v = u == null ? null : load(u); if (v != null) l.put(v); } } catch (Exception e) { /* nothing to paste */ }
            answer(id, true, l.toString());
        }
        /** the screen inside a rectangle (in screen pixels), exactly as it is shown */
        @JavascriptInterface public void capture(final String id, final int x, final int y, final int w, final int h) {
            runOnUiThread(new Runnable() { @Override public void run() {
                try {
                    int[] at = new int[2]; web.getLocationInWindow(at); final Bitmap b = Bitmap.createBitmap(Math.max(1, w), Math.max(1, h), Bitmap.Config.ARGB_8888);
                    PixelCopy.request(getWindow(), new Rect(at[0] + x, at[1] + y, at[0] + x + b.getWidth(), at[1] + y + b.getHeight()), b, new PixelCopy.OnPixelCopyFinishedListener() {
                        @Override public void onPixelCopyFinished(final int result) { new Thread(new Runnable() { @Override public void run() { answer(id, result == 0, result == 0 ? url(b) : "The screen could not be read"); } }).start(); }
                    }, new Handler(Looper.getMainLooper()));
                } catch (Exception e) { answer(id, false, "The screen could not be read"); }
            } });
        }

        @JavascriptInterface public void share(String id, String text, String title, String base64, String mime) {
            try {
                Intent i = new Intent(Intent.ACTION_SEND);
                if (base64.isEmpty()) i.setType("text/plain"); else {
                    File dir = new File(getCacheDir(), "shared"), f = new File(dir, title.replaceAll("[^A-Za-z0-9 ._-]", "_")); dir.mkdirs();
                    FileOutputStream o = new FileOutputStream(f); o.write(Base64.decode(base64, Base64.DEFAULT)); o.close();
                    Uri u = new Uri.Builder().scheme("content").authority("com.eray.quantumfromzero.shared").appendPath(f.getName()).appendQueryParameter("t", mime).build();
                    i.setType(mime); i.putExtra(Intent.EXTRA_STREAM, u); i.setClipData(ClipData.newRawUri("", u)); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                if (!text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                if (!title.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, title);
                startActivity(Intent.createChooser(i, null)); answer(id, true, "");
            } catch (Exception e) { answer(id, false, "Could not share this"); }
        }

        /** a picture of a 3D scene goes into the gallery (Android 10 and later need no permission for it), on older phones into the share window */
        @JavascriptInterface public void saveImage(String name, String dataUrl) {
            String base64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
            if (Build.VERSION.SDK_INT < 29) { share("", "", name, base64, "image/png"); return; }
            Uri u = null;
            try {
                ContentValues v = new ContentValues(); v.put("_display_name", name.replaceAll("[^A-Za-z0-9 ._-]", "_")); v.put("mime_type", "image/png"); v.put("relative_path", "Pictures/Quantum from Zero"); v.put("is_pending", 1);
                u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                OutputStream o = getContentResolver().openOutputStream(u); o.write(Base64.decode(base64, Base64.DEFAULT)); o.close();
                v = new ContentValues(); v.put("is_pending", 0); getContentResolver().update(u, v, null, null);
            } catch (Exception e) { if (u != null) getContentResolver().delete(u, null, null); share("", "", name, base64, "image/png"); }
        }

        /** the phone's own speech window asks for the microphone itself */
        @JavascriptInterface public void listen(String id, String lang, String prompt) {
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH); i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM); i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang); i.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt); i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            listening = id;
            try { startActivityForResult(i, LISTEN); } catch (Exception e) { listening = null; answer(id, false, "Speech recognition is not available on this phone"); }
        }

        @JavascriptInterface public void speak(final String id, final String text, final String lang, final double rate) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (voice != null) { say(id, text, lang, rate); return; }
                    voice = new TextToSpeech(MainActivity.this, new TextToSpeech.OnInitListener() {
                        @Override public void onInit(int s) {
                            if (s != TextToSpeech.SUCCESS) { voice = null; answer(id, false, "No voice is installed on this phone"); return; }
                            voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                @Override public void onStart(String u) { }
                                @Override public void onDone(String u) { answer(u, true, ""); }
                                @Override public void onError(String u) { answer(u, false, "The voice stopped"); }
                                @Override public void onStop(String u, boolean i) { answer(u, true, ""); }
                            });
                            say(id, text, lang, rate);
                        }
                    });
                }
            });
        }
        private void say(String id, String text, String lang, double rate) { voice.setLanguage(Locale.forLanguageTag(lang)); voice.setSpeechRate((float) rate); if (voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) answer(id, false, "The voice did not start"); }
        @JavascriptInterface public void hush() { runOnUiThread(new Runnable() { @Override public void run() { if (voice != null) voice.stop(); } }); }
    }
}
