package cz.vodnicesty.pilot;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.*;
import android.util.AtomicFile;
import android.view.View;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.Toast;
import android.widget.FrameLayout;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

public final class MainActivity extends Activity implements LocationListener {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private final ExecutorService pool=Executors.newFixedThreadPool(3);
    private final Set<String> pending=Collections.newSetFromMap(new ConcurrentHashMap<String, Boolean>());
    private final Map<String,String> links=new HashMap<>();
    private final Map<String,String> profiles=new HashMap<>();
    private WebView web;
    private FrameLayout root;
    private final Paint navigationPaint=new Paint();
    private LocationManager gps;
    private boolean foreground, locating, awaitingLocation;
    private String export;
    private int requestSerial;

    @Override public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        try {
            JSONArray sources=new JSONArray(read(getAssets().open("links.json"),500000));
            for(int i=0;i<sources.length();i++){
                String url=sources.getString(i);
                Uri u=Uri.parse(url);
                if("https".equals(u.getScheme())&&u.getHost()!=null&&u.getUserInfo()==null)
                    links.put("ohre-"+i,url);
            }
        } catch(Exception e) { message("Odkazy na zdroje nejsou dostupné."); }
        try {
            JSONArray rows=new JSONArray(read(getAssets().open("stations.json"),500000));
            for(int i=0;i<rows.length();i++){
                JSONObject row=rows.getJSONObject(i);
                String id=row.getString("id");
                if(id.matches("0-203-1-[A-Z]*[0-9]{6}") && !id.endsWith("-110200"))
                    profiles.put(id,row.optString("profile",""));
            }
        } catch(Exception e) { message("Seznam stanic je nedostupný."); }
        gps=(LocationManager)getSystemService(LOCATION_SERVICE);
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(244,248,247));
        // Android 15 draws three-button navigation over the app. Give that strip
        // its own surface even when the device keeps dark icons in night mode.
        root=new FrameLayout(this){
            @Override protected void dispatchDraw(Canvas canvas){
                super.dispatchDraw(canvas);
                if(Build.VERSION.SDK_INT>=35&&getPaddingBottom()>0)
                    canvas.drawRect(0,getHeight()-getPaddingBottom(),getWidth(),getHeight(),navigationPaint);
            }
        };
        navigationPaint.setColor(Color.rgb(244,248,247));
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        WebSettings settings=web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptEnabled(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){ return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req) {
                String url=req.getUrl().toString();
                if(url.startsWith(ORIGIN)) {
                    String name=url.substring(ORIGIN.length());
                    if(name.matches("[a-z0-9_-]+\\.(js|css|html|json)|p[0-9]+\\.jpg")) try {
                        String type=name.endsWith(".jpg")?"image/jpeg":name.endsWith(".js")?"application/javascript":name.endsWith(".json")?"application/json":
                            name.endsWith(".css")?"text/css":"text/html";
                        return new WebResourceResponse(type,name.endsWith(".jpg")?null:"UTF-8",getAssets().open(name));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        web.addJavascriptInterface(new Bridge(),"Device");
        setContentView(root);
        web.loadUrl(ORIGIN+"index.html");
    }
    private static String read(InputStream input,int limit)throws IOException {
        try(InputStream in=input; ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
            byte[] buf=new byte[16384];
            int n;
            while((n=in.read(buf))!=-1) {
                if(bytes.size()+n>limit)throw new IOException("size");
                bytes.write(buf,0,n);
            }
            return bytes.toString("UTF-8");
        }
    }
    private void message(String text) {
        runOnUiThread(()->Toast.makeText(this,text,Toast.LENGTH_SHORT).show());
    }
    private void fire(String event,Object... args) {
        JSONArray fields=new JSONArray();
        fields.put(event);
        for(Object a:args)fields.put(a);
        runOnUiThread(()->{
            if(web!=null&&!isFinishing())web.evaluateJavascript("window.onDevice && window.onDevice.apply(null,"+fields+")",null);
        });
    }
    private AtomicFile storage(String key) {
        if(!"state".equals(key) && !profiles.containsKey(key)) throw new IllegalArgumentException();
        return new AtomicFile(new File(getNoBackupFilesDir(),key+".json"));
    }
    private class Bridge {
        @JavascriptInterface public boolean online(){
            ConnectivityManager c=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
            NetworkCapabilities n=c.getNetworkCapabilities(c.getActiveNetwork());
            return n!=null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        }
        @JavascriptInterface public synchronized String load(String key) {
            try {return read(storage(key).openRead(),4000000);}
            catch(FileNotFoundException e){return "";}
            catch(Exception e){return "!";}
        }
        @JavascriptInterface public synchronized boolean save(String key,String text) {
            FileOutputStream out=null;
            AtomicFile f=storage(key);
            try {
                byte[] bytes=text.getBytes(StandardCharsets.UTF_8);
                if(bytes.length>3900000) return false;
                new JSONObject(text);
                out=f.startWrite();
                out.write(bytes);
                f.finishWrite(out);
                return true;
            }catch(Exception e){if(out!=null)f.failWrite(out);return false;}
        }
        @JavascriptInterface public boolean refresh(String id) {
            if(!profiles.containsKey(id)||!pending.add(id))return false;
            pool.execute(()->{
                HttpsURLConnection c=null;
                String response="";
                try {
                    c=(HttpsURLConnection)new URL("https://opendata.chmi.cz/hydrology/now/data/"+id+".json").openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(12000);
                    c.setUseCaches(false); c.setInstanceFollowRedirects(false);
                    if(c.getResponseCode()==200) {
                        String str=read(c.getInputStream(),1500000);
                        JSONObject json=new JSONObject(str);
                        if(id.equals(json.getJSONArray("objList").getJSONObject(0).getString("objID")))response=str;
                    }
                }catch(Exception ignore){}
                finally {
                    if(c!=null)c.disconnect();
                    pending.remove(id);
                    fire("water",id,response,System.currentTimeMillis());
                }
            });
            return true;
        }
        @JavascriptInterface public void source(String key){
            String url=links.get(key);
            if("cc".equals(key))url="https://creativecommons.org/licenses/by/4.0/";
            if("hydro".equals(key))url="https://opendata.chmi.cz/hydrology/now/";
            if("geo".equals(key))url="https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-P.jsonld";
            if(profiles.containsKey(key) && profiles.get(key).matches("[0-9]+"))
                url="https://hydro.chmi.cz/hpps/pov/objekt/"+profiles.get(key);
            if(url==null)return;
            Uri uri=Uri.parse(url);
            runOnUiThread(()->{
                try {startActivity(new Intent(Intent.ACTION_VIEW,uri));}
                catch(Exception e){message("Odkaz se nepodařilo otevřít.");}
            });
        }
        @JavascriptInterface public void theme(boolean dark) {
            runOnUiThread(()->{
                int color=dark?Color.rgb(16,38,47):Color.rgb(244,248,247);
                int navigation=dark?Color.rgb(145,183,181):color;
                navigationPaint.setColor(navigation);
                root.invalidate();
                getWindow().getDecorView().setBackgroundColor(color);
                getWindow().setStatusBarColor(color);
                getWindow().setNavigationBarColor(navigation);
                if(Build.VERSION.SDK_INT>=30) {
                    WindowInsetsController bars=getWindow().getInsetsController();
                    int light=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                              WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    if(bars!=null)bars.setSystemBarsAppearance(dark?WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS:light,light);
                    getWindow().setNavigationBarContrastEnforced(false);
                } else {
                    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR|
                        (dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR));
                }
            });
        }
        @JavascriptInterface public void locate(boolean enable) {
            runOnUiThread(()->{
                if(!enable){ stopGPS();return; }
                if(!foreground)return;
                if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED) {
                    awaitingLocation=true;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},41);
                } else startGPS();
            });
        }
        @JavascriptInterface public void signal(boolean buzz,boolean beep){
            runOnUiThread(()->{
                if(!foreground)return;
                try {
                    if(buzz)((Vibrator)getSystemService(VIBRATOR_SERVICE)).vibrate(VibrationEffect.createOneShot(160,VibrationEffect.DEFAULT_AMPLITUDE));
                    if(beep){
                        ToneGenerator tone=new ToneGenerator(AudioManager.STREAM_NOTIFICATION,55);
                        tone.startTone(ToneGenerator.TONE_PROP_BEEP,140);
                        web.postDelayed(tone::release,300);
                    }
                }catch(RuntimeException ignored){}
            });
        }
        @JavascriptInterface public void exportJson(String text) {
            runOnUiThread(()->{
                if(!foreground||export!=null||text.length()>2000000){message("Výpis nelze připravit.");return;}
                export=text;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,"Vodni-cesty-denik.json");
                try{startActivityForResult(i,42);}catch(Exception e){export=null;message("Úložiště není dostupné.");}
            });
        }
    }
    @Override public void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=42)return;
        String text=export;
        export=null;
        if(result!=RESULT_OK||data==null||data.getData()==null||text==null){message("Uložení zrušeno.");return;}
        try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){
            out.write(text.getBytes(StandardCharsets.UTF_8));
        }catch(Exception e){message("Výpis se nepodařilo uložit.");return;}
        message("Výpis uložen.");
    }
    private void startGPS() {
        try {
            if(!gps.isProviderEnabled(LocationManager.GPS_PROVIDER))throw new IllegalStateException();
            gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,5000L,0f,this);
            locating=true;
            fire("waiting");
        } catch(Exception ex){stopGPS();fire("denied");}
    }
    private void stopGPS() {
        awaitingLocation=false;
        if(locating){gps.removeUpdates(this);locating=false;fire("lost");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] perms,int[] grant) {
        super.onRequestPermissionsResult(code,perms,grant);
        if(code==41&&awaitingLocation) {
            awaitingLocation=false;
            if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED)startGPS();
            else fire("denied");
        }
    }
    @Override public void onLocationChanged(Location location) {
        if(!foreground||!locating)return;
        long age=(SystemClock.elapsedRealtimeNanos()-location.getElapsedRealtimeNanos())/1000000;
        if(age<0||age>=60000||!location.hasAccuracy()||location.getAccuracy()>100){fire("invalid");return;}
        int serial=++requestSerial;
        fire("position",location.getLatitude(),location.getLongitude(),location.getAccuracy(),System.currentTimeMillis()-age);
        web.postDelayed(()->{if(locating&&serial==requestSerial)fire("invalid");},60000-age);
    }
    @Override public void onProviderDisabled(String provider){if(locating){stopGPS();fire("denied");}}
    @Override public void onProviderEnabled(String provider){}
    @Override public void onStatusChanged(String provider,int status,Bundle extras){}
    @Override protected void onResume(){super.onResume();foreground=true;fire("resume");}
    @Override protected void onPause(){foreground=false;if(locating)stopGPS();super.onPause();}
    @Override protected void onStop(){stopGPS();super.onStop();}
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.goBack ? window.goBack() : false",val->{if(!"true".equals(val))finish();});
    }
    @Override protected void onDestroy(){
        stopGPS();pool.shutdownNow();web.destroy();web=null;super.onDestroy();
    }
}
