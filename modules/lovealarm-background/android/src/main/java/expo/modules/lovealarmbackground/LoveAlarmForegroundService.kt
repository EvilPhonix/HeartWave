package expo.modules.lovealarmbackground

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log

/**
 * A foreground service that exists for one reason: to keep the app process (and
 * with it the React Native JS runtime, the BLE advertisement, the GATT server and
 * the scan) alive after the user leaves the app or swipes it from recents.
 *
 * Unlike expo-ble-kit's ConnectionService, this does not depend on a BLE
 * connection, so LoveAlarm stays discoverable and ringable even when no other
 * LoveAlarm phone has been seen yet.
 */
class LoveAlarmForegroundService : Service() {

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      running = false
      stopForegroundCompat()
      stopSelf()
      return START_NOT_STICKY
    }

    return try {
      val notification = buildNotification(this)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(
          NOTIFICATION_ID,
          notification,
          ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE,
        )
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      running = true
      START_NOT_STICKY
    } catch (error: Exception) {
      // Android 12+ refuses a start from the background, and Android 14+ one
      // without a granted Bluetooth permission. Leave the app running as it was.
      running = false
      Log.w(TAG, "Android did not let LoveAlarm run in the background", error)
      stopSelf()
      START_NOT_STICKY
    }
  }

  override fun onDestroy() {
    running = false
    stopForegroundCompat()
    super.onDestroy()
  }

  private fun stopForegroundCompat() {
    stopForeground(STOP_FOREGROUND_REMOVE)
  }

  companion object {
    const val TAG = "LoveAlarmBackground"
    const val ACTION_START = "expo.modules.lovealarmbackground.action.START"
    const val ACTION_STOP = "expo.modules.lovealarmbackground.action.STOP"

    private const val NOTIFICATION_ID = 0x10a1
    private const val CHANNEL_ID = "lovealarm.background"
    private const val CHANNEL_NAME = "Background listening"

    /** Whether our own foreground service is up. Written on the main thread. */
    @Volatile
    var running: Boolean = false
      internal set

    /** The notification shown while the service keeps LoveAlarm alive. */
    fun buildNotification(context: Context): Notification {
      val manager = context.getSystemService(NotificationManager::class.java)
      val channel = NotificationChannel(
        CHANNEL_ID,
        CHANNEL_NAME,
        NotificationManager.IMPORTANCE_LOW,
      ).apply {
        description = "Shown while LoveAlarm stays visible to nearby phones."
        setShowBadge(false)
      }
      manager.createNotificationChannel(channel)

      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        PendingIntent.getActivity(
          context,
          0,
          it,
          PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
      }
      val app = context.applicationInfo
      val icon = context.resources
        .getIdentifier("notification_icon", "drawable", context.packageName)
        .takeIf { it != 0 }
        ?: app.icon

      return Notification.Builder(context, CHANNEL_ID)
        .setContentTitle("LoveAlarm is listening")
        .setContentText("Staying visible to nearby hearts while the app is closed.")
        .setSmallIcon(icon)
        .setOngoing(true)
        .setCategory(Notification.CATEGORY_SERVICE)
        .setShowWhen(false)
        .setContentIntent(launch)
        .apply {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
          }
        }
        .build()
    }
  }
}
