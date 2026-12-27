package tech.stratosglobal.pdftoolshub;

import android.app.Activity;
import android.content.*;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import org.json.JSONArray;

public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final int OPEN=1, SAVE=2;
    private final List<Uri> shared=new ArrayList<>();
    private final Export export=new Export();
    private WebView web;
    private ValueCallback<Uri[]> picker;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        Intent intent=getIntent();
        String action=intent.getAction();
        boolean viewing=Intent.ACTION_VIEW.equals(action);
        if(viewing || Intent.ACTION_SEND.equals(action) || Intent.ACTION_SEND_MULTIPLE.equals(action)){
            try {
                if(viewing) add(intent.getData());
                else if(Intent.ACTION_SEND_MULTIPLE.equals(action)){
                    ArrayList<Uri> files=intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                    if(files!=null) for(Uri file:files)add(file);
                } else add(intent.getParcelableExtra(Intent.EXTRA_STREAM));
                if(shared.isEmpty() && intent.getClipData()!=null){
                    ClipData clip=intent.getClipData();
                    for(int i=0;i<clip.getItemCount();i++)add(clip.getItemAt(i).getUri());
                }
                if(shared.isEmpty())throw new IOException();
            } catch(Exception e){
                shared.clear();
                toast("Could not open this selection. Choose up to 60 local PDFs.");
            }
        }
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(3,116,100));
        web=new WebView(this);
        frame.addView(web);
        if(android.os.Build.VERSION.SDK_INT>=35){
            frame.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets edge=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(edge.left,edge.top,edge.right,edge.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        web.addJavascriptInterface(export,"HubAndroid");
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                return serve(r);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(picker!=null) picker.onReceiveValue(null);
                picker=callback;
                Intent choose=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                choose.setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                for(String type:params.getAcceptTypes()){
                    if(type.equals("application/pdf"))choose.setType(type);
                    if(type.startsWith("image/"))choose.setType("image/*");
                }
                try { startActivityForResult(choose,OPEN); }
                catch(ActivityNotFoundException e){picker=null;callback.onReceiveValue(null);toast("No file picker available.");}
                return true;
            }
        });
        web.loadUrl("https://"+HOST+"/index.html"+(shared.isEmpty()?"":viewing?"?view=1":"?share=1"));
    }

    private void add(Uri uri) throws IOException {
        if(uri==null)return;
        if(!"content".equals(uri.getScheme()) || shared.size()>=60)throw new IOException();
        if(!shared.contains(uri))shared.add(uri);
    }

    private String name(int i){
        try(Cursor c=getContentResolver().query(shared.get(i),new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
            if(c!=null&&c.moveToFirst()){
                String n=c.getString(0);
                if(n!=null&&n.toLowerCase(Locale.ROOT).endsWith(".pdf"))return n;
            }
        } catch(RuntimeException ignored){}
        return "Document-"+(i+1)+".pdf";
    }

    private WebResourceResponse serve(WebResourceRequest r){
        Uri u=r.getUrl();
        try {
            if(!"GET".equals(r.getMethod())||!"https".equals(u.getScheme())||!HOST.equals(u.getAuthority()))throw new IOException();
            String path=u.getPath().substring(1);
            if(path.contains("..")||path.contains("\\"))throw new IOException();
            String type="application/octet-stream";
            InputStream stream;
            if(path.equals("selection")){
                JSONArray names=new JSONArray();
                for(int i=0;i<shared.size();i++)names.put(name(i));
                stream=new ByteArrayInputStream(names.toString().getBytes("UTF-8"));
                type="application/json";
            } else if(path.matches("input/[0-9]+")){
                Uri uri=shared.get(Integer.parseInt(path.substring(6)));
                stream=getContentResolver().openInputStream(uri);
                if(stream==null)throw new IOException();
                type="application/pdf";
            } else {
                if(path.isEmpty())path="index.html";
                if(path.endsWith(".js")||path.endsWith(".mjs"))type="text/javascript";
                else if(path.endsWith(".html"))type="text/html";
                else if(path.endsWith(".css"))type="text/css";
                else if(path.endsWith(".wasm"))type="application/wasm";
                else if(path.endsWith(".woff"))type="font/woff";
                else if(path.endsWith(".webp"))type="image/webp";
                stream=getAssets().open("site/"+path);
            }
            return new WebResourceResponse(type,type.startsWith("text/")?"UTF-8":null,200,"OK",
                    Collections.singletonMap("Cache-Control","no-store"),stream);
        }catch(Exception e){
            return new WebResourceResponse("text/plain","UTF-8",404,"Unavailable",null,new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        boolean ok=result==RESULT_OK&&data!=null;
        if(request==OPEN&&picker!=null){
            List<Uri> uris=new ArrayList<>();
            if(ok&&data.getClipData()!=null){
                ClipData clip=data.getClipData();
                for(int i=0;i<clip.getItemCount();i++)uris.add(clip.getItemAt(i).getUri());
            }else if(ok&&data.getData()!=null)uris.add(data.getData());
            uris.removeIf(u->u==null||!"content".equals(u.getScheme()));
            picker.onReceiveValue(uris.isEmpty()?null:uris.toArray(new Uri[0]));
            picker=null;
        }
        if(request==SAVE){
            export.target=ok?data.getData():null;
            if(export.target!=null&&!"content".equals(export.target.getScheme()))export.target=null;
            web.evaluateJavascript("window.onHubSave?.("+(export.target!=null)+")",null);
        }
    }

    // Only the location returned by Android's Create Document picker is writable.
    public final class Export {
        private volatile Uri target;
        private OutputStream out;
        @JavascriptInterface public void choose(String filename,String mime){
            runOnUiThread(()->{
                Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE,filename);
                try{startActivityForResult(save,SAVE);}
                catch(ActivityNotFoundException e){toast("No save location available.");web.evaluateJavascript("window.onHubSave?.(false)",null);}
            });
        }
        @JavascriptInterface public synchronized boolean write(String chunk,boolean last){
            if(target==null)return false;
            try{
                if(out==null)out=getContentResolver().openOutputStream(target,"wt");
                out.write(Base64.decode(chunk,Base64.NO_WRAP));
                if(last){out.close();out=null;target=null;}
                return true;
            }catch(Exception e){close();return false;}
        }
        synchronized void close(){
            if(out!=null)try{out.close();}catch(IOException ignored){}
            out=null;target=null;
        }
    }
    private void toast(String message){Toast.makeText(this,message,Toast.LENGTH_LONG).show();}
    @Override public void onBackPressed(){
        web.evaluateJavascript("(function(){const d=document.querySelector('dialog[open]');if(d){d.dispatchEvent(new Event('cancel'));d.close();return true}const b=document.querySelector('.workspace .back');if(b){b.click();return true}return false})()",
            result->{if(!"true".equals(result))finish();});
    }
    @Override protected void onDestroy(){
        export.close();
        if(picker!=null)picker.onReceiveValue(null);
        web.destroy();
        super.onDestroy();
    }
}
