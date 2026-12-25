package vn.nhipngay.mobile;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
public class FocusAlarm extends BroadcastReceiver{
 @Override public void onReceive(Context context,Intent intent){
  long expected=intent.getLongExtra("end",0);
  if(expected<=0||expected!=context.getSharedPreferences(MainActivity.PREF,0).getLong("end",0)||System.currentTimeMillis()<expected)return;
  if(Build.VERSION.SDK_INT>=33&&context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
  MainActivity.createChannel(context);
  PendingIntent launch=PendingIntent.getActivity(context,72,new Intent(context,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(context,MainActivity.CHANNEL):new Notification.Builder(context);
  b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("Đã xong phiên tập trung").setContentText("Hãy nghỉ ngơi và tiếp tục theo nhịp của bạn.").setContentIntent(launch).setAutoCancel(true);
  ((NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE)).notify(1,b.build());
 }
}
