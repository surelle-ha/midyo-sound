package expo.modules.midyoaudio

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.media.audiofx.AudioEffect
import android.media.audiofx.Equalizer
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import kotlin.math.roundToInt

internal class ListeningEngine private constructor(private val context: Context) {
  private val audio = context.getSystemService(AudioManager::class.java)
  private val handler = Handler(Looper.getMainLooper())
  private val history = context.getSharedPreferences("midyo-listening", Context.MODE_PRIVATE)
  private val mediaAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()
  private val externalSessions = linkedMapOf<Int, String>()
  private val effects = mutableMapOf<Int, SessionEffect>()
  private val attempted = mutableSetOf<Int>()
  private var observer: ((Map<String, Any?>) -> Unit)? = null
  private var service: ListeningService? = null
  private var servicePending = false
  private var shown = false
  private var hidden = false
  private var bluetoothName: String? = null
  private var battery: String? = null
  private var movement: String? = null
  private val equalizerSupported by lazy {
    runCatching { AudioEffect.queryEffects()?.any { it.type == AudioEffect.EFFECT_TYPE_EQUALIZER } == true }.getOrDefault(false)
  }
  private var equalizerEnabled = false
  private var gains = listOf(0.0, 0.0, 0.0, 0.0, 0.0)
  private var keepHistory = false
  private var listeningSinceTick = false
  private var lastTick = SystemClock.elapsedRealtime()
  private var route: AudioDeviceInfo? = null
  private var testTone: android.media.AudioTrack? = null
  private val appSeconds = mutableMapOf<String, Long>()
  private var mediaActive = false
  private var listening = false
  private var equalizerActive = false
  private var lastSent: Map<String, Any?>? = null

  private val audioReceiver = object : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
      val session = intent.getIntExtra(AudioEffect.EXTRA_AUDIO_SESSION, -1)
      val owner = intent.getStringExtra(AudioEffect.EXTRA_PACKAGE_NAME) ?: return
      if (session <= 0 || owner == context.packageName) return
      when (intent.action) {
        AudioEffect.ACTION_OPEN_AUDIO_EFFECT_CONTROL_SESSION -> externalSessions[session] = owner
        AudioEffect.ACTION_CLOSE_AUDIO_EFFECT_CONTROL_SESSION -> {
          if (externalSessions[session] != owner) return
          externalSessions.remove(session)
          releaseEffect(session)
        }
      }
      // Keep bounded state for apps that never send a close event.
      if (externalSessions.size > 12) externalSessions.keys.first().let {
        externalSessions.remove(it)
        releaseEffect(it)
      }
      tick()
    }
  }

  private val timer = object : Runnable {
    override fun run() {
      tick()
      handler.postDelayed(this, 2_000L)
    }
  }

  init {
    val filter = IntentFilter().apply {
      addAction(AudioEffect.ACTION_OPEN_AUDIO_EFFECT_CONTROL_SESSION)
      addAction(AudioEffect.ACTION_CLOSE_AUDIO_EFFECT_CONTROL_SESSION)
    }
    if (Build.VERSION.SDK_INT >= 33) context.registerReceiver(audioReceiver, filter, Context.RECEIVER_EXPORTED)
    else @Suppress("UnspecifiedRegisterReceiverFlag") context.registerReceiver(audioReceiver, filter)
    handler.post(timer)
  }

  fun observe(next: ((Map<String, Any?>) -> Unit)?) {
    handler.post {
      observer = next
      lastSent = null
      tick()
    }
  }

  private fun AudioDeviceInfo.isBluetoothMedia() =
    type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || type == AudioDeviceInfo.TYPE_BLE_HEADSET ||
      type == AudioDeviceInfo.TYPE_HEARING_AID

  private fun bluetoothRoute(): AudioDeviceInfo? {
    val connected = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).filter { it.isBluetoothMedia() }
    val devices = if (Build.VERSION.SDK_INT >= 33) {
      runCatching { audio.getAudioDevicesForAttributes(mediaAttributes) }.getOrDefault(emptyList())
    } else {
      @Suppress("DEPRECATION")
      if (audio.isBluetoothA2dpOn) connected else emptyList()
    }
    return devices.firstOrNull { device -> connected.any { it.id == device.id } }
      ?: if (mediaActive) null else connected.singleOrNull()
  }

  private fun date(daysAgo: Int = 0): String {
    val calendar = Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, -daysAgo) }
    return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(calendar.time)
  }

  private fun AudioDeviceInfo.historyKey(): String {
    val address = if (Build.VERSION.SDK_INT >= 28) address else ""
    val key = address.ifBlank { productName.toString() }
    return "device:" + key.hashCode() + ":"
  }

  private fun tick() {
    val now = SystemClock.elapsedRealtime()
    val elapsed = (now - lastTick).coerceIn(0, 2_500)
    lastTick = now
    val previousRoute = route?.id
    mediaActive = audio.isMusicActive
    route = bluetoothRoute()
    if (previousRoute != route?.id) appSeconds.clear()
    listening = route != null && mediaActive
    if (route == null) stopTone()
    val owner = externalSessions.values.distinct().singleOrNull()
    if (listening && listeningSinceTick && previousRoute == route?.id && owner != null) {
      appSeconds[owner] = (appSeconds[owner] ?: 0) + elapsed
    }
    if (keepHistory && listeningSinceTick && listening && previousRoute == route?.id && elapsed > 0) {
      val today = date()
      val device = route?.historyKey()
      val edit = history.edit().putLong(today, history.getLong(today, 0) + elapsed)
        .putLong("total", history.getLong("total", 0) + elapsed)
        .remove(date(31))
      edit.putLong("dna-time", history.getLong("dna-time", 0) + elapsed)
      if (equalizerEnabled) gains.forEachIndexed { band, gain ->
        val key = "dna-band-$band"
        edit.putLong(key, history.getLong(key, 0) + (gain * 100).roundToInt() * elapsed)
      }
      if (device != null) {
        edit.putLong(device + "total", history.getLong(device + "total", 0) + elapsed)
          .putLong(device + today, history.getLong(device + today, 0) + elapsed)
      }
      if (history.getString("pruned-at", null) != today) {
        val cutoff = date(30)
        history.all.keys.filter { it.startsWith("device:") && it.substringAfterLast(':').let { date -> date != "total" && date < cutoff } }
          .forEach(edit::remove)
        edit.putString("pruned-at", today)
      }
      edit.apply()
    }
    listeningSinceTick = listening
    updateEffects()
    updateService()
    val current = status()
    if (current != lastSent) {
      lastSent = current
      observer?.invoke(current)
    }
  }

  private fun soundHistory(): Map<String, Any> {
    val time = history.getLong("dna-time", 0)
    val gains = List(5) { band ->
      if (time > 0) history.getLong("dna-band-$band", 0) / (100.0 * time) else 0.0
    }
    return mapOf("seconds" to (time / 1000).toDouble(), "gains" to gains)
  }

  fun status(): Map<String, Any?> = mapOf(
    "route" to route?.let {
      mapOf("name" to it.productName.toString(), "id" to it.historyKey(),
        "address" to if (Build.VERSION.SDK_INT >= 28) it.address else null)
    },
    "soundHistory" to soundHistory(),
    "apps" to appSeconds.map { (owner, duration) -> mapOf("packageName" to owner, "seconds" to (duration / 1000).toInt(), "name" to runCatching { context.packageManager.getApplicationLabel(context.packageManager.getApplicationInfo(owner, 0)).toString() }.getOrDefault(owner)) },
    "bluetoothEnabled" to runCatching {
      if (Build.VERSION.SDK_INT >= 31 && context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) null
      else context.getSystemService(android.bluetooth.BluetoothManager::class.java).adapter?.isEnabled
    }.getOrNull(),
    "playing" to listening,
    "mediaActive" to mediaActive,
    "mediaMuted" to (audio.isStreamMute(AudioManager.STREAM_MUSIC) || audio.getStreamVolume(AudioManager.STREAM_MUSIC) == 0),
    "equalizerActive" to equalizerActive,
    "equalizerSupported" to equalizerSupported,
    "deviceTodaySeconds" to (route?.let { history.getLong(it.historyKey() + date(), 0) / 1000 } ?: 0).toInt(),
    "deviceTotalSeconds" to (route?.let { history.getLong(it.historyKey() + "total", 0) / 1000 } ?: 0).toInt(),
    "todaySeconds" to (history.getLong(date(), 0) / 1000).toInt(),
    "totalSeconds" to (history.getLong("total", 0) / 1000).toInt(),
    "week" to (6 downTo 0).map { offset ->
      val key = date(offset)
      mapOf("date" to key, "seconds" to (history.getLong(key, 0) / 1000).toInt())
    }
  )

  fun clearHistory() {
    history.edit().clear().apply()
    appSeconds.clear()
    listeningSinceTick = false
    tick()
  }

  fun configure(enabled: Boolean, values: List<Double>, countTime: Boolean = true) {
    // Close the interval with the old configuration before switching profiles.
    tick()
    if (equalizerEnabled != enabled) attempted.retainAll(effects.keys)
    equalizerEnabled = enabled
    if (values.size == 5) gains = values.map { it.coerceIn(-12.0, 12.0) }
    keepHistory = countTime
    updateEffects(applyGains = true)
    tick()
  }

  private class SessionEffect(val effect: Equalizer) {
    private val levels = List(effect.numberOfBands.toInt()) { effect.getBandLevel(it.toShort()) }
    private val enabled = effect.enabled

    fun release() {
      runCatching {
        if (effect.hasControl()) {
          levels.forEachIndexed { band, level -> effect.setBandLevel(band.toShort(), level) }
          effect.setEnabled(enabled)
        }
      }
      effect.release()
    }
  }

  private fun releaseEffect(session: Int) {
    effects.remove(session)?.release()
    attempted.remove(session)
  }

  private fun updateEffects(applyGains: Boolean = false) {
    val desired = if (equalizerEnabled && route != null) externalSessions.keys else emptySet()
    (attempted - desired).forEach(::releaseEffect)
    (desired - attempted).forEach { session ->
      attempted.add(session)
      val effect = runCatching { Equalizer(0, session) }.getOrNull() ?: return@forEach
      val hadControl = runCatching { effect.hasControl() }.getOrDefault(false)
      val owned = if (hadControl) runCatching { SessionEffect(effect) }.getOrNull() else null
      if (owned == null) {
        effect.release()
      } else if (runCatching { setGains(effect); effect.setEnabled(true) == AudioEffect.SUCCESS }.getOrDefault(false)) {
        effects[session] = owned
      } else {
        owned.release()
      }
    }
    if (applyGains) effects.values.forEach { session ->
      runCatching { if (session.effect.hasControl()) setGains(session.effect) }
    }
    equalizerActive = listening && effects.values.any { session ->
      runCatching { session.effect.enabled && session.effect.hasControl() }.getOrDefault(false)
    }
  }

  private fun setGains(effect: Equalizer) {
    val reference = listOf(60.0, 230.0, 910.0, 3600.0, 14000.0).map { kotlin.math.ln(it) }
    val range = effect.bandLevelRange
    repeat(effect.numberOfBands.toInt()) { band ->
      val hz = effect.getCenterFreq(band.toShort()) / 1000.0
      val position = kotlin.math.ln(hz.coerceAtLeast(1.0))
      val upper = reference.indexOfFirst { it > position }
      val gain = when {
        upper < 0 -> gains.last()
        upper == 0 -> gains.first()
        else -> {
          val fraction = (position - reference[upper - 1]) / (reference[upper] - reference[upper - 1])
          gains[upper - 1] + fraction * (gains[upper] - gains[upper - 1])
        }
      }
      effect.setBandLevel(band.toShort(), (100 * gain).roundToInt().coerceIn(range[0].toInt(), range[1].toInt()).toShort())
    }
  }

  fun startTone(channel: String) {
    stopTone()
    val output = bluetoothRoute() ?: return
    val rate = 24000
    val frames = rate / 2
    val pcm = ShortArray(frames * 2)
    repeat(frames) { i ->
      val envelope = kotlin.math.min(1.0, kotlin.math.min(i / 240.0, (frames - i) / 240.0))
      val value = (1400 * envelope * kotlin.math.sin(2 * Math.PI * 440 * i / rate)).toInt().toShort()
      if (channel != "right") pcm[i * 2] = value
      if (channel != "left") pcm[i * 2 + 1] = value
    }
    val track = android.media.AudioTrack.Builder().setAudioAttributes(mediaAttributes)
      .setAudioFormat(android.media.AudioFormat.Builder().setSampleRate(rate)
        .setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT)
        .setChannelMask(android.media.AudioFormat.CHANNEL_OUT_STEREO).build())
      .setTransferMode(android.media.AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.size * 2).build()
    testTone = track
    track.setPreferredDevice(output)
    track.write(pcm, 0, pcm.size)
    track.setLoopPoints(0, frames, -1)
    track.play()
    handler.postDelayed({ if (testTone === track) stopTone() }, 5000)
  }

  fun stopTone() {
    testTone?.let { runCatching { it.stop() }; it.release() }
    testTone = null
  }

  fun cue() {
    runCatching {
      val rate = 24000
      val samples = ShortArray(432) { index ->
        val envelope = kotlin.math.exp(-index / 70.0)
        (1200 * envelope * kotlin.math.sin(index * 2 * Math.PI * 1500 / rate)).toInt().toShort()
      }
      val click = android.media.AudioTrack.Builder().setAudioAttributes(mediaAttributes)
        .setAudioFormat(android.media.AudioFormat.Builder().setSampleRate(rate)
          .setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT)
          .setChannelMask(android.media.AudioFormat.CHANNEL_OUT_MONO).build())
        .setTransferMode(android.media.AudioTrack.MODE_STATIC).setBufferSizeInBytes(samples.size * 2).build()
      click.write(samples, 0, samples.size)
      click.play()
      handler.postDelayed({ runCatching { click.stop() }; click.release() }, 100)
    }
  }

  @SuppressLint("MissingPermission")
  fun pairedDevices(): List<Map<String, Any?>> {
    if (Build.VERSION.SDK_INT >= 31 && context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) return emptyList()
    return runCatching {
      context.getSystemService(android.bluetooth.BluetoothManager::class.java).adapter?.bondedDevices
        ?.filter { it.bluetoothClass?.majorDeviceClass == android.bluetooth.BluetoothClass.Device.Major.AUDIO_VIDEO }
        ?.map { mapOf("name" to (it.name ?: "Audio device"), "address" to it.address,
          "ble" to (it.type == android.bluetooth.BluetoothDevice.DEVICE_TYPE_LE || it.type == android.bluetooth.BluetoothDevice.DEVICE_TYPE_DUAL)) } ?: emptyList()
    }.getOrDefault(emptyList())
  }

  fun resetAll() {
    stopTone()
    equalizerEnabled = false
    keepHistory = false
    effects.keys.toList().forEach(::releaseEffect)
    externalSessions.clear()
    appSeconds.clear()
    history.edit().clear().apply()
    shown = false
    bluetoothName = null
    battery = null
    movement = null
    tick()
  }

  fun showMediaVolume() {
    audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_SAME, AudioManager.FLAG_SHOW_UI)
  }

  fun updateDevice(show: Boolean, name: String?, level: String?, warning: String?) {
    if (shown != show || bluetoothName != name) hidden = false
    shown = show
    bluetoothName = name
    battery = level
    movement = warning
    tick()
  }

  fun attachService(active: ListeningService) {
    service = active
    servicePending = false
    tick()
  }

  fun detachService(active: ListeningService) {
    if (active === service) service = null
    servicePending = false
  }

  fun dismissNotification() {
    hidden = true
    tick()
  }

  @SuppressLint("InlinedApi")
  private fun updateService() {
    val hasBluetoothPermission = Build.VERSION.SDK_INT < 31 ||
      context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED
    val keepVisible = shown && !hidden && hasBluetoothPermission && (route != null || bluetoothName != null)
    val current = service
    if (!keepVisible) {
      current?.stopSelf()
      return
    }
    if (current == null && !servicePending) {
      val intent = Intent(context, ListeningService::class.java)
      servicePending = runCatching {
        if (Build.VERSION.SDK_INT >= 26) {
          // Start only from an allowed foreground context. A denied start retries after the UI resumes.
          context.startForegroundService(intent)
        } else context.startService(intent)
        true
      }.getOrDefault(false)
    } else if (current != null) {
      // A service started before state changed must still publish immediately.
      val title = bluetoothName ?: route?.productName?.toString() ?: "Midyo"
      val batteryLabel = battery ?: "Battery unavailable"
      val eqLabel = when {
        equalizerActive -> "EQ active"
        equalizerEnabled -> "EQ waiting"
        else -> "EQ off"
      }
      current.publish(title, batteryLabel, eqLabel, movement)
    }
  }

  companion object {
    @Volatile private var instance: ListeningEngine? = null
    fun get(context: Context): ListeningEngine = instance ?: synchronized(this) {
      instance ?: ListeningEngine(context.applicationContext).also { instance = it }
    }
  }
}
