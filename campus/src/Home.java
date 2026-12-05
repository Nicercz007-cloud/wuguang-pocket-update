package top.nicercz007.wuguang.campus;
import android.app.*;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import java.net.*;
import org.json.JSONObject;
public class Home extends Activity {
 WebView page;
 static final String BASE="https://raw.githubusercontent.com/Nicercz007-cloud/wuguang-pocket-update/main/campus/";
 void browse(Uri u){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){note("没有找到可以打开网址的浏览器");}}
 void note(String s){android.widget.Toast.makeText(this,s,0).show();}
 void update(){new Thread(()->{try{URLConnection c=new URL(BASE+"android.json").openConnection();c.setConnectTimeout(8000);c.setReadTimeout(8000);
 try(java.util.Scanner sc=new java.util.Scanner(c.getInputStream(),"UTF-8")){JSONObject j=new JSONObject(sc.useDelimiter("\\A").next()); int code=j.getInt("versionCode");String name=j.getString("versionName");String apk=j.getString("apk");runOnUiThread(()->{if(code<=1)note("已是最新版本 v0.0.1");else if(apk.matches("[A-Za-z0-9._-]+\\.apk"))new AlertDialog.Builder(this).setMessage("发现新版 "+name).setPositiveButton("下载",(d,w)->browse(Uri.parse(BASE+apk))).setNegativeButton("取消",null).show();});}}
 catch(Exception e){runOnUiThread(()->note("暂时无法检查更新，请稍后重试"));}}).start();}
 public void onCreate(Bundle b){super.onCreate(b);page=new WebView(this);setContentView(page);page.getSettings().setJavaScriptEnabled(true);page.getSettings().setDomStorageEnabled(true);page.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if("pocket".equals(u.getScheme()))update();else if("https".equals(u.getScheme()))browse(u);return true;}});page.loadUrl("file:///android_asset/home.html");}
}