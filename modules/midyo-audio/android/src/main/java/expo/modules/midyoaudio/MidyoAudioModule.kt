package expo.modules.midyoaudio

import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MidyoAudioModule : Module() {
  private fun engine() = ListeningEngine.get(requireNotNull(appContext.reactContext).applicationContext)

  override fun definition() = ModuleDefinition {
    Name("MidyoAudio")
    Events("onAudioStatus")

    OnStartObserving("onAudioStatus") {
      engine().observe { sendEvent("onAudioStatus", it) }
    }
    OnStopObserving("onAudioStatus") {
      engine().observe(null)
    }

    AsyncFunction("startTone") { channel: String -> engine().startTone(channel) }.runOnQueue(Queues.MAIN)
    AsyncFunction("stopTone") { engine().stopTone() }.runOnQueue(Queues.MAIN)
    AsyncFunction("cue") { engine().cue() }.runOnQueue(Queues.MAIN)
    AsyncFunction("resetAll") { engine().resetAll() }.runOnQueue(Queues.MAIN)
    AsyncFunction("getPairedDevices") { engine().pairedDevices() }.runOnQueue(Queues.MAIN)
    AsyncFunction("getStatus") { engine().status() }.runOnQueue(Queues.MAIN)
    AsyncFunction("getMediaAppIcon") { packageName: String ->
      mediaAppIcon(requireNotNull(appContext.reactContext), packageName)
    }
    AsyncFunction("configure") { enabled: Boolean, gains: List<Double>, countTime: Boolean ->
      engine().configure(enabled, gains, countTime)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("updateDevice") { show: Boolean, name: String?, battery: String?, movement: String? ->
      engine().updateDevice(show, name, battery, movement)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("showMediaVolume") { engine().showMediaVolume() }.runOnQueue(Queues.MAIN)
    AsyncFunction("clearHistory") { engine().clearHistory() }.runOnQueue(Queues.MAIN)
  }
}
