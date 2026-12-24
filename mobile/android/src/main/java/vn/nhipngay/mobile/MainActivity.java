package vn.nhipngay.mobile;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.util.Locale;

/** Native companion: full product opens in system browser; timer works locally. */
public class MainActivity extends Activity {
    static final String PREF = "focus_local_v1", CHANNEL = "focus_finish";
    static final int GREEN = Color.rgb(18,75,73);
    private TextView clock, status;
    private Button stop;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable(){public void run(){renderTimer();handler.postDelayed(this,1000);}};
    private int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
    private TextView text(String value,float size,int color){
        TextView view=new TextView(this);view.setText(value);view.setTextSize(size);view.setTextColor(color);
        view.setPadding(0,dp(8),0,dp(8));return view;
    }
    private Button button(String label,Runnable action){
        Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setMinHeight(dp(52));b.setOnClickListener(v->action.run());return b;
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);createChannel(this);
        ScrollView scroll=new ScrollView(this); scroll.setFillViewport(true);scroll.setBackgroundColor(0xfff5f7f6);
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(22),dp(26),dp(22),dp(26));
        scroll.setOnApplyWindowInsetsListener((v,insets)->{
            scroll.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;
        });
        scroll.addView(root);
        ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.app_icon);root.addView(icon,new LinearLayout.LayoutParams(dp(62),dp(62)));
        TextView title=text("Nhịp Ngày",30,GREEN);title.setTypeface(null,1);root.addView(title);
        root.addView(text("Quản lý thời gian · Cá nhân và doanh nghiệp",16,0xff426362));
        root.addView(button("Mở Nhịp Ngày",this::openWeb));
        root.addView(text("Đăng nhập, lịch, công việc và đồng bộ mở trong trình duyệt bảo mật trên thiết bị.",14,0xff426362));
        TextView focus=text("Tập trung",23,GREEN);focus.setTypeface(null,1);root.addView(focus);
        root.addView(text("Hẹn giờ riêng trên thiết bị, không gửi dữ liệu đến doanh nghiệp.",14,0xff426362));
        clock=text("25:00",47,GREEN);clock.setTypeface(null,1);clock.setGravity(Gravity.CENTER);root.addView(clock);
        status=text("",14,0xff426362);status.setGravity(Gravity.CENTER);root.addView(status);
        root.addView(button("Tập trung 25 phút",()->startTimer(25)));
        root.addView(button("Tập trung 50 phút",()->startTimer(50)));
        stop=button("Dừng phiên",this::stopTimer);root.addView(stop);
        root.addView(text("Thông báo kết thúc có thể bị hệ điều hành trì hoãn. Không có đồng bộ ca khi ứng dụng đã đóng.",13,0xff426362));
        root.addView(text("Phiên bản thử nghiệm 7.5.1 · Không phải bản Play Store",12,0xff426362));
        setContentView(scroll);scroll.requestApplyInsets();renderTimer();
    }
    private void openWeb(){
        Uri url=Uri.parse(getString(R.string.site_url));
        if(!"https".equals(url.getScheme()))return;
        Intent open=new Intent(Intent.ACTION_VIEW,url);
        // Browser Custom Tab extras: a compatible browser may keep the experience within a tab.
        // Browsers without Custom Tabs treat this as a normal secure HTTPS link.
        Bundle options=new Bundle();options.putBinder("android.support.customtabs.extra.SESSION",null);
        open.putExtras(options);open.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR",GREEN);
        try{startActivity(open);}catch(ActivityNotFoundException e){Toast.makeText(this,"Hãy cài trình duyệt để mở Nhịp Ngày.",Toast.LENGTH_LONG).show();}
    }
    private void startTimer(int minutes){
        if(end()>System.currentTimeMillis()){
            Toast.makeText(this,"Dừng phiên hiện tại trước khi bắt đầu phiên mới.",Toast.LENGTH_SHORT).show();return;
        }
        long end=System.currentTimeMillis()+minutes*60000L;
        getSharedPreferences(PREF,0).edit().putLong("end",end).apply();
        schedule(this,end);renderTimer();
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},101);
    }
    private long end(){return getSharedPreferences(PREF,0).getLong("end",0);}
    private void stopTimer(){
        getSharedPreferences(PREF,0).edit().remove("end").apply();
        ((AlarmManager)getSystemService(ALARM_SERVICE)).cancel(alarm(this,0));
        ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).cancel(1);renderTimer();
    }
    private void renderTimer(){
        if(clock==null)return;
        long e=end(),left=Math.max(0,(e-System.currentTimeMillis()+999)/1000);
        clock.setText(e==0?"25:00":String.format(Locale.ROOT,"%02d:%02d",left/60,left%60));
        stop.setEnabled(e!=0);status.setText(e==0?"Sẵn sàng cho một phiên tập trung":left>0?"Đang tập trung · Có thể dừng bất cứ lúc nào":"Phiên đã kết thúc. Hãy nghỉ một chút.");
    }
    static PendingIntent alarm(Context context,long end){
        Intent i=new Intent(context,FocusAlarm.class);i.putExtra("end",end);
        return PendingIntent.getBroadcast(context,71,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void schedule(Context context,long end){
        ((AlarmManager)context.getSystemService(ALARM_SERVICE)).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,end,alarm(context,end));
    }
    static void createChannel(Context context){
        if(Build.VERSION.SDK_INT>=26)((NotificationManager)context.getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(new NotificationChannel(CHANNEL,"Kết thúc tập trung",NotificationManager.IMPORTANCE_DEFAULT));
    }
    @Override protected void onResume(){super.onResume();handler.removeCallbacks(tick);handler.post(tick);}
    @Override protected void onPause(){handler.removeCallbacks(tick);super.onPause();}
}
