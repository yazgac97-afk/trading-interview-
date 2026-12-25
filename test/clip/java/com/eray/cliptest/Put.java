package com.eray.cliptest;
import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.widget.TextView;
public class Put extends Activity {
    @Override protected void onCreate(Bundle b) { super.onCreate(b); TextView t = new TextView(this); t.setText("pictures copied"); setContentView(t); }
    @Override public void onWindowFocusChanged(boolean on) {
        if (!on) return;
        ClipData d = ClipData.newUri(getContentResolver(), "pictures", Uri.parse("content://com.eray.cliptest.pics/a.png")); d.addItem(new ClipData.Item(Uri.parse("content://com.eray.cliptest.pics/b.png")));
        ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(d);
    }
}
