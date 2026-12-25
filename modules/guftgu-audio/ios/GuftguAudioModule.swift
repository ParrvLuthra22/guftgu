import AVFoundation
import ExpoModulesCore

// While the microphone is recording, iOS switches the Taptic Engine off unless the app asks for
// it to stay on. The interruption is a pair of heavy taps, so we ask. This is the whole module.
public class GuftguAudioModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GuftguAudio")

    // Throws (so the JavaScript promise rejects) if iOS refuses. The caller logs it and carries on.
    AsyncFunction("allowHapticsDuringRecording") { () -> Bool in
      try AVAudioSession.sharedInstance().setAllowHapticsAndSystemSoundsDuringRecording(true)
      return true
    }
  }
}
