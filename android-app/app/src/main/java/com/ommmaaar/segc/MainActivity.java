package com.ommmaaar.segc;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.SslErrorHandler;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * SEGC Android shell v3.0.0 — compatible with Android 5.0
 * (API 21) and newer, all screen sizes/densities, no AndroidX.
 * Loads the live web app directly (always the newest version).
 * SEGC is a cloud platform (Supabase), so internet is required.
 * Lecture/series/exam PDF downloads go to Downloads (DownloadManager
 * for http(s), SegcAndroid JS bridge for blob/data exports).
 * Every API newer than 21 is guarded by a Build.VERSION check.
 */
public class MainActivity extends Activity {

    private static final String APP_URL =
            "https://ommmaaar062-cyber.github.io/segc-omar/";
    private static final String APP_HOST = "ommmaaar062-cyber.github.io";
    private static final int FILE_CHOOSER = 1001;
    private static final int PERM_STORAGE = 1002;

    private WebView webView;
    private ProgressBar progress;
    private LinearLayout errorView;
    private ValueCallback<Uri[]> fileCallback;
    private boolean pageFailed = false;
    private String pendingName;
    private String pendingBase64;

    /** Receives exported files (base64) from the web app. */
    public class SaveBridge {
        @JavascriptInterface
        public void saveFile(final String name, final String base64) {
            runOnUiThread(new Runnable() {
                @Override public void run() { saveToDownloads(name, base64); }
            });
        }
    }

    private boolean needsLegacyStoragePermission() {
        return Build.VERSION.SDK_INT >= 23 && Build.VERSION.SDK_INT <= 28
                && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                        != PackageManager.PERMISSION_GRANTED;
    }

    private void saveToDownloads(String name, String base64) {
        if (needsLegacyStoragePermission()) {
            pendingName = name;
            pendingBase64 = base64;
            requestPermissions(
                    new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE},
                    PERM_STORAGE);
            return;
        }
        writeFile(name, base64);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERM_STORAGE && pendingName != null) {
            // Granted: public Downloads. Denied: writeFile falls back to
            // the app-specific folder, which needs no permission.
            writeFile(pendingName, pendingBase64);
            pendingName = null;
            pendingBase64 = null;
        }
    }

    private void writeFile(String name, String base64) {
        try {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            String lower = name.toLowerCase();
            String mime = lower.endsWith(".pdf") ? "application/pdf"
                    : lower.endsWith(".json") ? "application/json"
                    : lower.endsWith(".png") ? "image/png"
                    : (lower.endsWith(".jpg") || lower.endsWith(".jpeg"))
                        ? "image/jpeg"
                    : "application/octet-stream";
            boolean savedPublic = false;
            if (Build.VERSION.SDK_INT >= 29) {
                // Scoped storage: MediaStore Downloads (API 29+).
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, name);
                values.put(MediaStore.Downloads.MIME_TYPE, mime);
                values.put(MediaStore.Downloads.RELATIVE_PATH,
                        Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(
                        MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) throw new IllegalStateException("insert failed");
                OutputStream out = getContentResolver().openOutputStream(uri);
                try { out.write(data); } finally { out.close(); }
                savedPublic = true;
            } else if (!needsLegacyStoragePermission()) {
                // Android 5-9 with permission (or pre-runtime-permission):
                // public Downloads folder.
                File dir = Environment.getExternalStoragePublicDirectory(
                        Environment.DIRECTORY_DOWNLOADS);
                if (!dir.exists()) dir.mkdirs();
                FileOutputStream out = new FileOutputStream(new File(dir, name));
                try { out.write(data); } finally { out.close(); }
                savedPublic = true;
            } else {
                // Permission denied: app-specific Downloads, no permission.
                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) dir = getFilesDir();
                FileOutputStream out = new FileOutputStream(new File(dir, name));
                try { out.write(data); } finally { out.close(); }
            }
            Toast.makeText(this, savedPublic
                    ? "تم الحفظ في التنزيلات: " + name
                    : "تم الحفظ في مجلد التطبيق: " + name,
                    Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "تعذّر حفظ الملف", Toast.LENGTH_LONG).show();
        }
    }

    private boolean handleUrl(String url) {
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        String scheme = uri.getScheme();
        if (APP_HOST.equals(uri.getHost())
                || "about".equals(scheme) || "data".equals(scheme)
                || "blob".equals(scheme)) {
            return false; // internal app pages
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) {
        }
        return true;
    }

    private void showError() {
        pageFailed = true;
        progress.setVisibility(View.GONE);
        errorView.setVisibility(View.VISIBLE);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().setStatusBarColor(Color.parseColor("#0b53c4"));
            getWindow().setNavigationBarColor(Color.parseColor("#0b53c4"));
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0b53c4"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);       // localStorage: session/progress
        settings.setDatabaseEnabled(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccess(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 21) {
            settings.setMixedContentMode(
                    WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }
        if (Build.VERSION.SDK_INT >= 26) {
            settings.setSafeBrowsingEnabled(true);
        }
        CookieManager.getInstance().setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= 21) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
        }

        webView.addJavascriptInterface(new SaveBridge(), "SegcAndroid");

        // Downloads: http(s) via DownloadManager; blob/data via JS bridge.
        webView.setDownloadListener(
                new android.webkit.DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent,
                    String contentDisposition, String mimeType, long length) {
                try {
                    if (url.startsWith("blob:") || url.startsWith("data:")) {
                        String name = URLUtil.guessFileName(
                                url, contentDisposition, mimeType);
                        String js = "fetch('" + url
                                + "').then(r=>r.blob()).then(b=>{"
                                + "var fr=new FileReader();fr.onload=function(){"
                                + "SegcAndroid.saveFile('" + name
                                + "',String(fr.result).split(',')[1]);};"
                                + "fr.readAsDataURL(b);});";
                        webView.evaluateJavascript(js, null);
                    } else {
                        DownloadManager.Request req =
                                new DownloadManager.Request(Uri.parse(url));
                        req.setMimeType(mimeType);
                        req.setNotificationVisibility(DownloadManager.Request
                                .VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                        req.setDestinationInExternalPublicDir(
                                Environment.DIRECTORY_DOWNLOADS,
                                URLUtil.guessFileName(url, contentDisposition,
                                        mimeType));
                        DownloadManager dm = (DownloadManager)
                                getSystemService(DOWNLOAD_SERVICE);
                        if (dm != null) dm.enqueue(req);
                        Toast.makeText(MainActivity.this, "بدأ التنزيل",
                                Toast.LENGTH_SHORT).show();
                    }
                } catch (Exception e) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW,
                                Uri.parse(url)));
                    } catch (Exception ignored) { }
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progress.setProgress(newProgress);
                progress.setVisibility(newProgress < 100
                        ? View.VISIBLE : View.GONE);
            }

            // File chooser (student PDF/image uploads), API 21+.
            @Override
            public boolean onShowFileChooser(WebView view,
                    ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), FILE_CHOOSER);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            // API 24+ path.
            @Override
            public boolean shouldOverrideUrlLoading(WebView view,
                    WebResourceRequest request) {
                return handleUrl(request.getUrl().toString());
            }

            // Pre-API 24 path (Android 5-6).
            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                pageFailed = false;
                errorView.setVisibility(View.GONE);
                progress.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
                if (!pageFailed) errorView.setVisibility(View.GONE);
            }

            // API 23+ error path.
            @Override
            public void onReceivedError(WebView view,
                    WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showError();
            }

            // Pre-API 23 error path (Android 5).
            @Override
            @SuppressWarnings("deprecation")
            public void onReceivedError(WebView view, int errorCode,
                    String description, String failingUrl) {
                if (failingUrl != null && failingUrl.startsWith(APP_URL)) {
                    showError();
                }
            }

            @Override
            public void onReceivedSslError(WebView view,
                    SslErrorHandler handler, SslError error) {
                handler.cancel();
                showError();
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        progress = new ProgressBar(this, null,
                android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        FrameLayout.LayoutParams pp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, 8);
        pp.gravity = Gravity.TOP;
        root.addView(progress, pp);

        // Error page with retry (Arabic, simple).
        errorView = new LinearLayout(this);
        errorView.setOrientation(LinearLayout.VERTICAL);
        errorView.setGravity(Gravity.CENTER);
        errorView.setBackgroundColor(Color.WHITE);
        errorView.setPadding(64, 64, 64, 64);
        TextView title = new TextView(this);
        title.setText("SEGC");
        title.setTextSize(26);
        title.setTextColor(Color.parseColor("#0b53c4"));
        title.setGravity(Gravity.CENTER);
        TextView msg = new TextView(this);
        msg.setText("تعذّر الاتصال. منصة SEGC تحتاج الإنترنت، تأكد من الاتصال ثم أعد المحاولة.");
        msg.setTextSize(17);
        msg.setGravity(Gravity.CENTER);
        msg.setPadding(0, 32, 0, 48);
        Button retry = new Button(this);
        retry.setText("إعادة المحاولة");
        retry.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                errorView.setVisibility(View.GONE);
                webView.loadUrl(APP_URL);
            }
        });
        errorView.addView(title);
        errorView.addView(msg);
        errorView.addView(retry);
        errorView.setVisibility(View.GONE);
        root.addView(errorView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        setContentView(root);

        if (savedInstanceState != null
                && webView.restoreState(savedInstanceState) != null) {
            // Restored previous page.
        } else {
            webView.loadUrl(APP_URL);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER && fileCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null) {
                if (Build.VERSION.SDK_INT >= 16 && data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    result = new Uri[n];
                    for (int i = 0; i < n; i++) {
                        result[i] = data.getClipData().getItemAt(i).getUri();
                    }
                } else if (data.getData() != null) {
                    result = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(result);
            fileCallback = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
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
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
