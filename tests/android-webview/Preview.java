package dev.birthday.qa26;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

// Emulator fixture only. Loads a bundled demo without internet or microphone permission.
public final class Preview extends Activity {
    private WebView view;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(true);
        view = new WebView(this);
        view.getSettings().setJavaScriptEnabled(true);
        setContentView(view);
        String id = getIntent().getStringExtra("theme");
        if (!"winter".equals(id) && !"amber".equals(id) && !"sakura".equals(id) && !"stars".equals(id)) {
            id = "sakura";
        }
        view.loadUrl("file:///android_asset/" + id + ".html");
    }

    @Override protected void onPause() {
        view.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        view.onResume();
    }

    @Override protected void onDestroy() {
        view.destroy();
        super.onDestroy();
    }
}
