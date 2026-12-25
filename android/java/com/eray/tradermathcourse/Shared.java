package com.eray.tradermathcourse;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Hands a file made in this app (a picture of an answer, a text file) to the app you share it with. */
public class Shared extends ContentProvider {
    private File file(Uri u) throws FileNotFoundException {
        String n = u.getLastPathSegment(); if (n == null || n.contains("/") || n.contains("..")) throw new FileNotFoundException();
        return new File(new File(getContext().getCacheDir(), "shared"), n);
    }
    @Override public boolean onCreate() { return true; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY); }
    @Override public String getType(Uri u) { String t = u.getQueryParameter("t"); return t == null ? "application/octet-stream" : t; }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE });
        try { File f = file(u); c.addRow(new Object[] { f.getName(), f.length() }); } catch (FileNotFoundException e) { /* empty */ }
        return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
