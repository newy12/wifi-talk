package com.newy12.firstrooster;

import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Collections;

public class MainActivity extends BridgeActivity {

    private static final long SPLASH_MS = 1400;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // 게임이 준비될 동안 시작 그림을 잠깐 보여 준다
        if (savedInstanceState == null) {
            long until = SystemClock.uptimeMillis() + SPLASH_MS;
            splash.setKeepOnScreenCondition(() -> SystemClock.uptimeMillis() < until);
        }
        if (getBridge() == null) return;

        WebView web = getBridge().getWebView();
        // 화면 가장자리에서 끌어도 뒤로 가기가 아니라 이동으로 받는다
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            web.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) ->
                v.setSystemGestureExclusionRects(Collections.singletonList(new Rect(0, 0, r - l, b - t)))
            );
        }
        // 뒤로 가기는 게임이 먼저 처리한다 (app.js 의 onBack). 첫 화면이면 앱을 뒤로 보낸다
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    web.evaluateJavascript("!!(window.onBack && onBack())", used -> {
                        if (!"true".equals(used)) moveTaskToBack(true);
                    });
                }
            }
        );
    }

    // 상태 표시줄과 이동 단추를 숨긴다. 가장자리를 쓸면 잠깐 나온다
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}
