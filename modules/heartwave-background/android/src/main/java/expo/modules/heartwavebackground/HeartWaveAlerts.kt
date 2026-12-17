package expo.modules.heartwavebackground

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log

/**
 * The one-shot pocket alarm: the bundled chime on the alarm stream plus a short
 * vibration pattern.
 *
 * This deliberately bypasses notifications. Android freezes a notification
 * channel's sound and vibration when the channel is first created, so an app
 * update cannot change them, and the user can mute the channel. The chime also
 * used to be scheduled through AlarmManager, which Doze defers while the phone is
 * in a pocket. Playing it here, from the process the foreground service keeps
 * alive, rings on the first like every time.
 */
object HeartWaveAlerts {
  private const val TAG = "HeartWaveBackground"
  // Soft 3-second release chime, encoded by scripts/build-alarm.py.
  private const val SOUND_NAME = "heartwave_alarm"
  private val VIBRATION = longArrayOf(0, 260, 180, 260, 180, 420)

  private var player: MediaPlayer? = null

  @Synchronized
  fun ring(context: Context?, sound: Boolean, vibration: Boolean) {
    if (context == null) {
      return
    }
    if (sound) {
      play(context)
    }
    if (vibration) {
      vibrate(context)
    }
  }

  private fun play(context: Context) {
    val resId = context.resources.getIdentifier(SOUND_NAME, "raw", context.packageName)
    if (resId == 0) {
      Log.w(TAG, "The alarm sound is not bundled in this build")
      return
    }

    // A second like while the first chime is still playing restarts it instead of
    // layering two players.
    releasePlayer()

    try {
      val next = MediaPlayer()
      next.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      )
      next.setDataSource(context, Uri.parse("android.resource://${context.packageName}/$resId"))
      next.isLooping = false
      next.setOnCompletionListener { completed ->
        if (player === completed) {
          player = null
        }
        completed.release()
      }
      next.setOnErrorListener { failed, what, extra ->
        Log.w(TAG, "Alarm playback failed ($what/$extra)")
        if (player === failed) {
          player = null
        }
        failed.release()
        true
      }
      next.prepare()
      next.start()
      player = next
    } catch (error: Exception) {
      Log.w(TAG, "Could not play the alarm chime", error)
    }
  }

  private fun releasePlayer() {
    player?.let { current ->
      runCatching { current.stop() }
      current.release()
    }
    player = null
  }

  private fun vibrate(context: Context) {
    val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      context.getSystemService(VibratorManager::class.java)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context.getSystemService(Vibrator::class.java)
    } ?: return

    if (!vibrator.hasVibrator()) {
      return
    }
    vibrator.vibrate(VibrationEffect.createWaveform(VIBRATION, -1))
  }
}
