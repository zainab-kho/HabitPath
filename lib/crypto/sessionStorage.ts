// @/lib/crypto/sessionStorage.ts
// where supabase keeps the sign-in session (including the long-lived refresh token).
//
// the session is too big for the iphone keychain on its own, so it's split in two:
// the session itself is encrypted and saved in AsyncStorage, and the random key that
// unlocks it lives in the keychain. someone copying the app's files gets only the
// locked session, and the key never leaves this device (it isn't backed up or restored).
//
// sessions saved the old way (plain text) are still read once, then re-saved encrypted,
// so nobody gets signed out by this change.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { base64ToBytes, bytesToBase64, decryptText, encryptText, generateMasterKey } from '@/lib/crypto/journalCrypto';

// marks a value as encrypted, so it can't be mistaken for an old plain-text session
const ENCRYPTED_PREFIX = 'enc1:';

// keychain names can only use letters, numbers, dots, dashes and underscores
const keySlot = (storageKey: string) => `session-key.${storageKey.replace(/[^A-Za-z0-9._-]/g, '_')}`;

const keychainOptions: SecureStore.SecureStoreOptions = {
    // readable once the phone has been unlocked after a restart, so the session can
    // refresh in the background, but never copied to another device
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

async function getKey(storageKey: string): Promise<Uint8Array | null> {
    const keyB64 = await SecureStore.getItemAsync(keySlot(storageKey), keychainOptions);
    return keyB64 ? base64ToBytes(keyB64) : null;
}

async function getOrCreateKey(storageKey: string): Promise<Uint8Array> {
    const existing = await getKey(storageKey);
    if (existing) return existing;

    const key = generateMasterKey();
    await SecureStore.setItemAsync(keySlot(storageKey), bytesToBase64(key), keychainOptions);
    return key;
}

const encryptedSessionStorage = {
    async getItem(storageKey: string): Promise<string | null> {
        const stored = await AsyncStorage.getItem(storageKey);
        if (!stored) return null;

        // saved before this file existed: move it over to the encrypted format
        if (!stored.startsWith(ENCRYPTED_PREFIX)) {
            await encryptedSessionStorage.setItem(storageKey, stored);
            return stored;
        }

        // no key, or a key that doesn't fit: treat it as signed out rather than crash
        const key = await getKey(storageKey);
        if (!key) return null;
        return decryptText(stored.slice(ENCRYPTED_PREFIX.length), key);
    },

    async setItem(storageKey: string, value: string): Promise<void> {
        const key = await getOrCreateKey(storageKey);
        await AsyncStorage.setItem(storageKey, ENCRYPTED_PREFIX + encryptText(value, key));
    },

    async removeItem(storageKey: string): Promise<void> {
        await AsyncStorage.removeItem(storageKey);
        await SecureStore.deleteItemAsync(keySlot(storageKey), keychainOptions);
    },
};

// the keychain only exists on phones, so the web version keeps the old storage
export const sessionStorage = Platform.OS === 'web' ? AsyncStorage : encryptedSessionStorage;
