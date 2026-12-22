// @/lib/crypto/keyStore.ts
//
// Where the master key lives on THIS device. Uses expo-secure-store, which is the
// iOS Keychain / Android Keystore — hardware-backed storage only your app can read.
//
// Two deliberate security choices:
//   • WHEN_UNLOCKED  — the key is only readable while the phone is unlocked.
//   • THIS_DEVICE_ONLY — it never syncs to iCloud or another device. Moving to a
//                        new phone goes through the passphrase, not a synced key.
//
// one catch: ios keeps keychain items even after the app is deleted, so a reinstall
// would find the old key and open the journal without the passphrase. so every saved
// key also gets a note in AsyncStorage, which IS wiped when the app is deleted.
// a key with no note is left over from a deleted install, and gets thrown away.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { STORAGE_KEYS } from '@/storage/keys';

const PREFIX = 'journal_master_key_';

// SecureStore keys allow only [A-Za-z0-9._-]; user ids are UUIDs (hyphens ok),
// but we sanitize just in case.
function slot(userId: string): string {
  return PREFIX + userId.replace(/[^A-Za-z0-9._-]/g, '_');
}

const unlockedHere = (userId: string) => STORAGE_KEYS.JOURNAL_UNLOCKED_HERE + userId;

/**
 * Run once at startup, before anything else saves to AsyncStorage. The first time this
 * install opens, empty storage means a fresh install (any keychain key is a leftover),
 * and storage with something in it means an update from a version without the notes
 * (its keys are real, so they're kept).
 */
export async function markInstall(): Promise<void> {
  if (await AsyncStorage.getItem(STORAGE_KEYS.INSTALL_MARKER)) return;
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.setItem(STORAGE_KEYS.INSTALL_MARKER, keys.length > 0 ? 'updated' : 'fresh');
}

/** Save the master key (base64) into the device keychain. */
export async function saveMasterKey(userId: string, keyB64: string): Promise<void> {
  await SecureStore.setItemAsync(slot(userId), keyB64, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  await AsyncStorage.setItem(unlockedHere(userId), '1');
}

/** Read the master key back (base64), or null if this device isn't unlocked yet. */
export async function loadMasterKey(userId: string): Promise<string | null> {
  const keyB64 = await SecureStore.getItemAsync(slot(userId));
  // no key means no encryption, or not unlocked here: nothing to check
  if (!keyB64) return null;

  if (await AsyncStorage.getItem(unlockedHere(userId))) return keyB64;

  // updated from 1.0, which saved keys without the note: the key is real, so add the note
  if ((await AsyncStorage.getItem(STORAGE_KEYS.INSTALL_MARKER)) === 'updated') {
    await AsyncStorage.setItem(unlockedHere(userId), '1');
    return keyB64;
  }

  // left over from a deleted install: forget it, so the passphrase is needed again
  await clearMasterKey(userId);
  return null;
}

/** Forget the master key on this device (re-locks the journal here). */
export async function clearMasterKey(userId: string): Promise<void> {
  await SecureStore.deleteItemAsync(slot(userId));
  await AsyncStorage.removeItem(unlockedHere(userId));
}
