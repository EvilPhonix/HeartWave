package expo.modules.lovealarmbackground

import android.content.Intent
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * JS bridge for the always-on background service that keeps LoveAlarm
 * discoverable while the app is closed or in the background.
 */
class LoveAlarmBackgroundModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LoveAlarmBackground")

    /**
     * Starts the foreground service. Android only allows this while the app is in
     * the foreground, so the app calls it when the radio comes up. Returns false
     * when Android refused (the app can carry on without it).
     */
    Function("start") {
      LoveAlarmForegroundService.running || startService()
    }

    /**
     * Stops the service, e.g. when pocket mode is turned off or BLE stops.
     * `stopService` (unlike `startService`) is allowed from the background, so
     * this also works once the app is already closed.
     */
    Function("stop") {
      LoveAlarmForegroundService.running = false
      val context = appContext.reactContext
      if (context != null) {
        context.stopService(Intent(context, LoveAlarmForegroundService::class.java))
      }
    }

    Function("isRunning") {
      LoveAlarmForegroundService.running
    }
  }

  private fun startService(): Boolean {
    val context = appContext.reactContext ?: return false
    return try {
      val intent = Intent(context, LoveAlarmForegroundService::class.java)
        .setAction(LoveAlarmForegroundService.ACTION_START)
      context.startService(intent)
      true
    } catch (error: Exception) {
      // BackgroundServiceStartNotAllowedException on Android 12+, or a missing
      // foreground-service declaration on an older build.
      Log.w(LoveAlarmForegroundService.TAG, "Could not start the background service", error)
      false
    }
  }
}
