package com.calcupallets.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Abre la misma página que se usa en la PC, así las mejoras llegan sin reinstalar. */
public class MainActivity extends Activity {
    private static final String INICIO = "https://djtechcool-create.github.io/CALCUPALLETS/";
    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " CalcuPalletsApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (r.getUrl().toString().startsWith(INICIO)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException ignorado) {
                    // No hay ninguna app que abra ese link.
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) mostrarError("Revisa que el celular tenga internet.");
            }

            @Override
            public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
                if (r.isForMainFrame()) mostrarError("La página respondió con el error " + e.getStatusCode() + ".");
            }
        });
        web.loadUrl(INICIO);
    }

    private void mostrarError(String detalle) {
        String html = "<meta name=viewport content='width=device-width'><body style='background:#12305c;color:#fff;"
                + "font:18px sans-serif;padding:30vh 24px;text-align:center'><h2>No se pudo abrir CalcuPallets</h2><p>"
                + detalle + "</p><p><a style='color:#fff;font-weight:bold' href='" + INICIO + "'>Reintentar</a></p>";
        web.post(() -> web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null));
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.cerrarDialogo && window.cerrarDialogo())", cerro -> {
            if (!"true".equals(cerro)) finish();
        });
    }
}
