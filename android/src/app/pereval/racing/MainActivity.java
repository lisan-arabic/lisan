package app.pereval.racing;

import android.app.Activity;
import android.Manifest;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.media.AudioAttributes;
import java.util.ArrayList;
import java.util.Locale;
import org.json.JSONObject;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Оболочка игры: страница лежит внутри приложения, интернет нужен только для онлайна и обновлений. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= 28) {
            // Рисуем и под вырезом камеры.
            try {
                WindowManager.LayoutParams p = getWindow().getAttributes();
                WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1);
                getWindow().setAttributes(p);
            } catch (Exception ignored) { }
        }
        web = new WebView(this);
        web.setBackgroundColor(0xff14191c);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        setContentView(web);
        hideBars();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        String agent = s.getUserAgentString();
        s.setUserAgentString(agent + " PerevalApp");
        web.addJavascriptInterface(new Bridge(), "PerevalAndroid");
        web.setWebChromeClient(new Mic());
        web.setWebViewClient(new Pages());
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View v) {
                return web.getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE;
            }
        });
        checkEngine(agent);
        initNpcTts();
        web.loadUrl("https://" + HOST + "/");
    }

    /** Старый системный браузер игру не потянет: говорим об этом понятно. */
    private void checkEngine(String agent) {
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(agent == null ? "" : agent);
        if (!m.find() || Integer.parseInt(m.group(1)) >= 94) return;
        new AlertDialog.Builder(this)
            .setTitle("Нужно обновить WebView")
            .setMessage("Игре нужен свежий компонент «Android System WebView». Обнови его в Google Play и открой игру снова.")
            .setPositiveButton("Обновить", new DialogInterface.OnClickListener() {
                @Override public void onClick(DialogInterface d, int w) {
                    open(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"));
                }
            })
            .setNegativeButton("Позже", null)
            .show();
    }

    private void open(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) { }
    }

    private class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            if ("/".equals(u.getPath())) {
                try {
                    return new WebResourceResponse("text/html", "utf-8", getAssets().open("game.html"));
                } catch (IOException ignored) { }
            }
            WebResourceResponse none = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            none.setStatusCodeAndReasonPhrase(404, "Not Found");
            return none;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            Uri u = Uri.parse(url);
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) open(u);
            return true;
        }
    }

    private PermissionRequest asked;
    private SpeechRecognizer npcRecognizer;
    private int npcPending = -1;
    private int npcGrantReady = -1;
    private TextToSpeech npcTts;
    private boolean npcTtsReady = false;
    private String npcUtterance;
    private int npcUtteranceCounter;
    private int npcSpeechId = -1;
    private boolean resumed = true;

    // Текстовые события с ID запроса. Никакого eval пользовательского текста.
    private void npcEvent(final int id, final String type, final String message) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript("window.__npcVoiceEvent&&window.__npcVoiceEvent("
                + id + "," + JSONObject.quote(type) + "," + JSONObject.quote(message == null ? "" : message) + ")", null);
        });
    }
    private void stopNpcListen() {
        npcPending = -1; npcGrantReady = -1;
        SpeechRecognizer old = npcRecognizer;
        npcRecognizer = null;
        if (old != null) {
            try { old.cancel(); old.destroy(); } catch (Exception ignored) { }
        }
    }
    private void startNpcListen(final int id) {
        stopNpcListen();
        if (!resumed) { npcEvent(id, "listen-error", "Игра неактивна."); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            npcPending = id;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 8);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            npcEvent(id, "listen-error", "Нет службы распознавания речи Android. Введите текст."); return;
        }
        try {
            final SpeechRecognizer r = SpeechRecognizer.createSpeechRecognizer(this);
            npcRecognizer = r;
            r.setRecognitionListener(new RecognitionListener() {
                private void end(String type, String text) {
                    if (npcRecognizer != r) return;
                    stopNpcListen(); npcEvent(id, type, text);
                }
                @Override public void onReadyForSpeech(Bundle p) { }
                @Override public void onBeginningOfSpeech() { }
                @Override public void onRmsChanged(float rms) { }
                @Override public void onBufferReceived(byte[] b) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onError(int error) {
                    String message = error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                        ? "no-speech" : error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS
                        ? "Разрешите микрофон в настройках Android." : "Служба распознавания речи не ответила.";
                    end("listen-error", message);
                }
                @Override public void onResults(Bundle data) {
                    ArrayList<String> words = data.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    end(words == null || words.isEmpty() ? "listen-error" : "result",
                        words == null || words.isEmpty() ? "no-speech" : words.get(0));
                }
                @Override public void onPartialResults(Bundle b) { }
                @Override public void onEvent(int t, Bundle b) { }
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU");
            i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
            i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            r.startListening(i);
        } catch (Exception e) { stopNpcListen(); npcEvent(id, "listen-error", "Не удалось включить микрофон."); }
    }
    private void initNpcTts() {
        npcTts = new TextToSpeech(this, status -> {
            if (npcTts == null || status != TextToSpeech.SUCCESS) return;
            int lang = npcTts.setLanguage(Locale.forLanguageTag("ru-RU"));
            npcTtsReady = lang != TextToSpeech.LANG_MISSING_DATA && lang != TextToSpeech.LANG_NOT_SUPPORTED;
            npcTts.setSpeechRate(.95f);
            npcTts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            npcTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String u) { }
                private void ended(final String u, final String type) {
                    runOnUiThread(() -> {
                        if (!u.equals(npcUtterance)) return;
                        int id = npcSpeechId; npcUtterance = null; npcSpeechId = -1; npcEvent(id, type, "");
                    });
                }
                @Override public void onDone(String u) { ended(u, "spoken"); }
                @Override public void onError(String u) { ended(u, "speak-error"); }
            });
        });
    }
    private void stopNpcSpeak() {
        npcUtterance = null; npcSpeechId = -1;
        if (npcTts != null) npcTts.stop();
    }
    private void speakNpc(int id, String text) {
        stopNpcSpeak();
        if (!resumed || !npcTtsReady || text == null || text.length() > 800) { npcEvent(id, "speak-error", ""); return; }
        npcSpeechId = id;
        npcUtterance = "npc-" + (++npcUtteranceCounter);
        if (npcTts.speak(text, TextToSpeech.QUEUE_FLUSH, null, npcUtterance) == TextToSpeech.ERROR) {
            stopNpcSpeak(); npcEvent(id, "speak-error", "");
        }
    }

    /** Микрофон для разговора с друзьями: только нашей странице и только после согласия человека. */
    private class Mic extends WebChromeClient {
        @Override
        public void onPermissionRequest(final PermissionRequest r) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    boolean audio = false;
                    for (String s : r.getResources()) audio |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(s);
                    if (!audio || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        r.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
                    } else {
                        asked = r;
                        requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 7);
                    }
                }
            });
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] got) {
        super.onRequestPermissionsResult(code, names, got);
        if (code == 8) {
            int id = npcPending; npcPending = -1;
            if (id >= 0) {
                if (got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED) { if (resumed) startNpcListen(id); else npcGrantReady = id; }
                else npcEvent(id, "listen-error", "Разрешите микрофон в настройках Android.");
            }
            return;
        }
        if (code != 7 || asked == null) return;
        if (got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED) asked.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        else asked.deny();
        asked = null;
    }

    private class Bridge {
        /** Страница проверяет, что приложение умеет давать микрофон. */
        @JavascriptInterface
        public boolean mic() { return true; }
        @JavascriptInterface
        public void npcListen(final int id) { runOnUiThread(() -> startNpcListen(id)); }
        @JavascriptInterface
        public void npcStopListen() { runOnUiThread(() -> stopNpcListen()); }
        @JavascriptInterface
        public void npcSpeak(final int id, final String text) { runOnUiThread(() -> speakNpc(id, text)); }
        @JavascriptInterface
        public void npcStopSpeak() { runOnUiThread(() -> stopNpcSpeak()); }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, text);
                    try {
                        startActivity(Intent.createChooser(i, "Позвать друзей"));
                    } catch (Exception ignored) { }
                }
            });
        }
    }

    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) hideBars();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.__back&&window.__back())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        resumed = false; if (npcPending < 0) stopNpcListen(); stopNpcSpeak();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        resumed = true; web.onResume();
        if (npcGrantReady >= 0) startNpcListen(npcGrantReady);
        hideBars();
    }

    @Override
    protected void onDestroy() {
        stopNpcListen(); stopNpcSpeak();
        if (npcTts != null) npcTts.shutdown(); npcTts = null;
        web.destroy(); web = null;
        super.onDestroy();
    }
}
