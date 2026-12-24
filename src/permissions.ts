import { ExpoSpeechRecognitionModule as Speech } from 'expo-speech-recognition';
import { Access, Grant, judgeAccess } from './access';

type Response = { granted: boolean; status: string; restricted?: boolean };

// "Not asked yet" is not a refusal. Only an explicit no, or a device that forbids it, counts.
const toGrant = (r: Response): Grant => ({
  granted: r.granted,
  denied: !r.granted && (r.status === 'denied' || r.restricted === true),
});

// Looks only. Never shows an iPhone permission pop-up.
export async function checkAccess(): Promise<Access> {
  try {
    const [mic, speech] = await Promise.all([Speech.getMicrophonePermissionsAsync(), Speech.getSpeechRecognizerPermissionsAsync()]);
    return judgeAccess(toGrant(mic), toGrant(speech));
  } catch {
    return { state: 'ask' };
  }
}

// Shows the iPhone pop-ups: microphone first, then speech recognition. That is the "ask you twice".
export async function requestAccess(): Promise<Access> {
  try {
    await Speech.requestMicrophonePermissionsAsync();
    await Speech.requestSpeechRecognizerPermissionsAsync();
  } catch {
    // Fall through: checkAccess reports whatever state the phone is really in.
  }
  return checkAccess();
}
