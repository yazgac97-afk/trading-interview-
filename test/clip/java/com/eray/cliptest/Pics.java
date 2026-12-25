package com.eray.cliptest;
import android.content.*;
import android.database.Cursor;
import android.graphics.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.*;
public class Pics extends ContentProvider {
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/png"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        try {
            boolean a = u.getPath().contains("a.png"); Bitmap b = Bitmap.createBitmap(a ? 1080 : 700, a ? 2400 : 400, Bitmap.Config.ARGB_8888); Canvas c = new Canvas(b); c.drawColor(a ? 0xff1f5f3f : 0xff7f3f1f); Paint p = new Paint(); p.setColor(-1); p.setTextSize(90); c.drawText(a ? "first picture" : "second", 60, 200, p);
            File f = new File(getContext().getCacheDir(), a ? "a.png" : "b.png"); FileOutputStream o = new FileOutputStream(f); b.compress(Bitmap.CompressFormat.PNG, 100, o); o.close(); return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
        } catch (IOException e) { throw new FileNotFoundException(e.getMessage()); }
    }
    @Override public Cursor query(Uri u, String[] a, String b, String[] c, String d) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String a, String[] b) { return 0; }
    @Override public int update(Uri u, ContentValues v, String a, String[] b) { return 0; }
}
