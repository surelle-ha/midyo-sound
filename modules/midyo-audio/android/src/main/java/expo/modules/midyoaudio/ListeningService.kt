package expo.modules.midyoaudio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

class ListeningService : Service() {
  private val engine get() = ListeningEngine.get(applicationContext)
  private var lastNotification: List<Any?>? = null
  private val manager get() = getSystemService(NotificationManager::class.java)

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == STOP) {
      stopSelf()
      engine.dismissNotification()
      return START_NOT_STICKY
    }
    engine.attachService(this)
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    engine.detachService(this)
    super.onDestroy()
  }

  fun publish(title: String, battery: String, equalizer: String, movement: String?) {
    val snapshot = listOf(title, battery, equalizer, movement)
    if (snapshot == lastNotification) return
    if (Build.VERSION.SDK_INT >= 26) {
      manager.createNotificationChannel(NotificationChannel(CHANNEL, "Listening status", NotificationManager.IMPORTANCE_LOW))
    }
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val stop = PendingIntent.getService(
      this, 0, Intent(this, ListeningService::class.java).setAction(STOP),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )
    val text = listOf(battery, equalizer, movement).filterNotNull().joinToString(" · ")
    @Suppress("DEPRECATION")
    val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(this, CHANNEL) else Notification.Builder(this)
    val notification = builder.setSmallIcon(R.drawable.midyo_notification)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(Notification.BigTextStyle().bigText(text))
      .setContentIntent(open)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setOnlyAlertOnce(true)
      .setOngoing(true)
      .addAction(Notification.Action.Builder(
        android.graphics.drawable.Icon.createWithResource(this, R.drawable.midyo_notification),
        "Hide", stop
      ).build())
      .build()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
    lastNotification = snapshot
  }

  companion object {
    private const val CHANNEL = "midyo-listening"
    private const val NOTIFICATION_ID = 2131
    private const val STOP = "expo.modules.midyoaudio.STOP"
  }
}
