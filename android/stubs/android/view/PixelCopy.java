package android.view;
/** Only for compiling: this class is part of Android 8 and later, the class list used here is older. Never packed into the app. */
public final class PixelCopy {
    public interface OnPixelCopyFinishedListener { void onPixelCopyFinished(int result); }
    public static void request(Window w, android.graphics.Rect r, android.graphics.Bitmap b, OnPixelCopyFinishedListener l, android.os.Handler h) { }
}
