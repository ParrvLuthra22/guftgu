import AsyncStorage from '@react-native-async-storage/async-storage';

// Whether the person has been through the opening. First run shows it; later runs go straight to Home.
const KEY = 'guftgu.openingDone.v1';

const GIVE_UP = 2000; // never keep the launch screen up longer than this waiting for storage

export async function readOpeningDone(): Promise<boolean> {
  try {
    const read = AsyncStorage.getItem(KEY).then((v) => v === '1');
    const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), GIVE_UP));
    return await Promise.race([read, timeout]);
  } catch {
    return false; // If storage fails, showing the opening again is the harmless mistake.
  }
}

export async function markOpeningDone(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {
    // Nothing to do. The opening will show once more next time.
  }
}
