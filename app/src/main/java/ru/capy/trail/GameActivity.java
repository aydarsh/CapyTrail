package ru.capy.trail;

import android.app.Activity;
import android.os.Bundle;
import android.content.SharedPreferences;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

public class GameActivity extends Activity {
    private WebView game;

    public static final class ProgressStore {
        private final SharedPreferences preferences;

        ProgressStore(SharedPreferences preferences) {
            this.preferences = preferences;
        }

        @JavascriptInterface public String load() {
            return preferences.getString("expedition", "");
        }

        @JavascriptInterface public boolean save(String snapshot) {
            // A completed move must survive even an immediate process kill.
            return preferences.edit().putString("expedition", snapshot).commit();
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff174c40);
        getWindow().setNavigationBarColor(0xff174c40);
        game = new WebView(this);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.addJavascriptInterface(new ProgressStore(getSharedPreferences("progress", MODE_PRIVATE)),
                "CapyProgress");
        setContentView(game);
        game.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onBackPressed() {
        game.evaluateJavascript("window.returnToMap && window.returnToMap()", result -> {
            if (!"true".equals(result)) super.onBackPressed();
        });
    }
}
