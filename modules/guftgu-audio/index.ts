import { requireOptionalNativeModule } from 'expo-modules-core';

type Native = { allowHapticsDuringRecording(): Promise<boolean> };

// Missing on Android and on a build made before this module existed. Then we do nothing.
const native = requireOptionalNativeModule<Native>('GuftguAudio');

// Tells iOS to keep vibrating while the microphone is open. Call it once the recording session is
// active, and again after every restart: iOS can forget the setting when the session is rebuilt.
// Never throws. Returns whether iOS accepted it, and the reason if it did not.
export async function allowHapticsDuringRecording(): Promise<{ ok: boolean; reason?: string }> {
  if (!native) return { ok: false, reason: 'native module not in this build' };
  try {
    await native.allowHapticsDuringRecording();
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  }
}
