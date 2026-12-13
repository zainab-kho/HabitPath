// @/app/(tabs)/more/journal/SetUpEncryption.tsx
//
// Key-management screen for the encrypted journal. Three states:
//   • create  — no vault yet: choose a strong passphrase → shown a recovery key once
//   • unlock  — vault exists but this device is locked: enter passphrase (or recovery key)
//   • ready   — encryption is on and this device is unlocked
//
// This screen only manages KEYS. Actual entry encryption comes in Phase 2.

import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAuth } from '@/contexts/AuthContext';
import { BUTTON_COLORS, COLORS } from '@/colors';
import { passphraseStrength, generateRandomPassword } from '@/lib/crypto/journalCrypto';
import * as Vault from '@/lib/crypto/journalVault';
import { migrateJournalEntries } from '@/lib/journal/migrateJournal';
import { fontStyles } from '@/styles';
import { AppLinearGradient } from '@/ui/AppLinearGradient';
import PageContainer from '@/ui/PageContainer';
import PageHeader from '@/ui/PageHeader';
import ShadowBox from '@/ui/ShadowBox';

// a font where every character is the same width, so the recovery key lines up.
// 'monospace' only exists on android, iphones have menlo
const MONO_FONT = Platform.select({ ios: 'Menlo', default: 'monospace' });

type Screen = 'loading' | 'create' | 'recovery' | 'unlock' | 'unlockRecovery' | 'ready' | 'regen';

// Match the Settings page palette: blue "Save" accent, neutral borders.
const ACCENT = BUTTON_COLORS.Save;
const DANGER = BUTTON_COLORS.Delete;

export default function SetUpEncryption() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const [screen, setScreen] = useState<Screen>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // create — passphrase starts as a strong generated password (editable)
  const [passphrase, setPassphrase] = useState('');
  const [showPass, setShowPass] = useState(true);
  const [recoveryDisplay, setRecoveryDisplay] = useState('');
  const [savedChecked, setSavedChecked] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyRecoveryKey = async () => {
    await Clipboard.setStringAsync(recoveryDisplay);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const regen = () => setPassphrase(generateRandomPassword());

  // unlock
  const [unlockPass, setUnlockPass] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');

  // regenerate recovery key — passphrase confirmation
  const [regenPass, setRegenPass] = useState('');

  const handleRegenerate = async () => {
    setBusy(true);
    setError(null);
    await paintBusy();
    try {
      const result = await Vault.regenerateRecoveryKey(userId, regenPass);
      if (result) {
        setRegenPass('');
        setSavedChecked(false);
        setCopied(false);
        setRecoveryDisplay(result.recoveryDisplay);
        setScreen('recovery'); // reuse the save-your-recovery-key flow
      } else {
        setError('That passphrase didn’t work. Check it and try again.');
      }
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  // let React paint the busy state ("Setting up…") before the CPU-heavy key
  // derivation starts — without this the button looks dead while Argon2 runs
  const paintBusy = () => new Promise(r => setTimeout(r, 30));

  const safeBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/more/journal');
  };

  useEffect(() => {
    (async () => {
      if (!userId) return;
      try {
        if (!(await Vault.hasVault(userId))) {
          setPassphrase(generateRandomPassword());
          return setScreen('create');
        }
        setScreen((await Vault.isUnlocked(userId)) ? 'ready' : 'unlock');
      } catch {
        setError('Could not reach the server. Check your connection and try again.');
        setScreen('unlock');
      }
    })();
  }, [userId]);

  const strength = passphraseStrength(passphrase);
  const canCreate = strength.ok && passphrase.trim().length > 0 && !busy;

  const handleCreate = async () => {
    setBusy(true);
    setError(null);
    await paintBusy();
    try {
      const { recoveryDisplay } = await Vault.setUpVault(userId, passphrase.trim());
      // start converting existing plaintext entries in the background
      migrateJournalEntries(userId).catch(() => {});
      setRecoveryDisplay(recoveryDisplay);
      setPassphrase('');
      setSavedChecked(false);
      setCopied(false);
      setScreen('recovery');
    } catch {
      setError('Something went wrong setting up encryption. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = async () => {
    setBusy(true);
    setError(null);
    await paintBusy();
    try {
      const ok = await Vault.unlockWithPassphrase(userId, unlockPass);
      if (ok) { setUnlockPass(''); setScreen('ready'); }
      else setError('That passphrase didn’t work. Try again, or use your recovery key.');
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockRecovery = async () => {
    setBusy(true);
    setError(null);
    await paintBusy();
    try {
      const ok = await Vault.unlockWithRecovery(userId, recoveryInput);
      if (ok) { setRecoveryInput(''); setScreen('ready'); }
      else setError('That recovery key didn’t match. Check it and try again.');
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppLinearGradient variant="settings.background">
      <PageContainer showBottomNav={false}>
        <PageHeader title="Journal Encryption" showBackButton />
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {screen === 'loading' && (
            <View style={{ paddingTop: 60, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={ACCENT} />
            </View>
          )}

          {/* ── CREATE ─────────────────────────────────────────────── */}
          {screen === 'create' && (
            <>
              <Text style={[fontStyles.h3, styles.heading]}>Lock your journal</Text>
              <Text style={styles.body}>
                Here&apos;s a strong passphrase we made for you — it&apos;s the only thing that can
                open your entries. Keep it, shuffle for a new one, or type your own strong one.
                You&apos;ll enter it once per device; day to day the journal just opens normally.
              </Text>

              <View style={styles.field}>
                <View style={styles.fieldHead}>
                  <Text style={fontStyles.label}>YOUR PASSPHRASE</Text>
                  <View style={{ flexDirection: 'row', gap: 16 }}>
                    <Pressable onPress={() => setShowPass(v => !v)}>
                      <Text style={styles.link}>{showPass ? 'Hide' : 'Show'}</Text>
                    </Pressable>
                    <Pressable onPress={regen}>
                      <Text style={styles.link}>Shuffle</Text>
                    </Pressable>
                  </View>
                </View>

                <TextInput
                  style={[styles.input, { minHeight: 58 }]}
                  value={passphrase}
                  onChangeText={setPassphrase}
                  placeholder="your passphrase"
                  placeholderTextColor={COLORS.Placeholder}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  autoCorrect={false}
                  multiline={showPass}
                />
                {passphrase.length > 0 && (
                  <Text style={[styles.hint, { color: strength.ok ? ACCENT : DANGER }]}>
                    {strength.label} — {strength.hint}
                  </Text>
                )}
              </View>

              <View style={styles.note}>
                <Text style={styles.noteText}>
                  There&apos;s no reset. If you forget this passphrase, your recovery key (next
                  screen) is the only way back in.
                </Text>
              </View>

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Button label={busy ? 'Setting up…' : 'Turn on encryption'} disabled={!canCreate} onPress={handleCreate} />
            </>
          )}

          {/* ── RECOVERY KEY ───────────────────────────────────────── */}
          {screen === 'recovery' && (
            <>
              <Text style={[fontStyles.h3, styles.heading]}>Save your recovery key</Text>
              <Text style={styles.body}>
                This is your only backup if you forget your passphrase. Write it down or save it in
                a password manager. We can&apos;t show it again.
              </Text>

              <ShadowBox contentBorderColor={BUTTON_COLORS.Save} shadowColor={BUTTON_COLORS.Save} shadowBorderColor={BUTTON_COLORS.Save}>
                <Text selectable style={styles.recovery}>{recoveryDisplay}</Text>
              </ShadowBox>

              <Pressable onPress={copyRecoveryKey} style={styles.centerLink}>
                <Text style={styles.link}>{copied ? 'Copied!' : 'Copy to clipboard'}</Text>
              </Pressable>

              <Pressable onPress={() => setSavedChecked(v => !v)} style={styles.checkRow}>
                <View style={[styles.checkbox, savedChecked && styles.checkboxOn]}>
                  {savedChecked && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.body}>I&apos;ve saved my recovery key.</Text>
              </Pressable>

              <Button label="Done" disabled={!savedChecked} onPress={() => setScreen('ready')} />
            </>
          )}

          {/* ── UNLOCK (passphrase) ────────────────────────────────── */}
          {screen === 'unlock' && (
            <>
              <Text style={[fontStyles.h3, styles.heading]}>Unlock on this device</Text>
              <Text style={styles.body}>
                Your journal is encrypted. Enter your passphrase once to unlock it here — after that
                it opens normally on this device.
              </Text>

              <View style={styles.field}>
                <Text style={fontStyles.label}>PASSPHRASE</Text>
                <TextInput
                  style={styles.input}
                  value={unlockPass}
                  onChangeText={setUnlockPass}
                  placeholder="your passphrase"
                  placeholderTextColor={COLORS.Placeholder}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleUnlock}
                />
              </View>

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Button label={busy ? 'Unlocking…' : 'Unlock'} disabled={!unlockPass || busy} onPress={handleUnlock} />

              <Pressable onPress={() => { setError(null); setScreen('unlockRecovery'); }} style={styles.centerLink}>
                <Text style={styles.link}>Forgot passphrase? Use recovery key</Text>
              </Pressable>
            </>
          )}

          {/* ── UNLOCK (recovery key) ──────────────────────────────── */}
          {screen === 'unlockRecovery' && (
            <>
              <Text style={[fontStyles.h3, styles.heading]}>Use your recovery key</Text>
              <Text style={styles.body}>Paste or type the recovery key you saved at setup.</Text>

              <View style={styles.field}>
                <Text style={fontStyles.label}>RECOVERY KEY</Text>
                <TextInput
                  style={[styles.input, styles.mono, { minHeight: 80 }]}
                  value={recoveryInput}
                  onChangeText={setRecoveryInput}
                  placeholder="XXXX-XXXX-XXXX-…"
                  placeholderTextColor={COLORS.Placeholder}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  multiline
                />
              </View>

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Button label={busy ? 'Checking…' : 'Unlock with recovery key'} disabled={!recoveryInput || busy} onPress={handleUnlockRecovery} />

              <Pressable onPress={() => { setError(null); setScreen('unlock'); }} style={styles.centerLink}>
                <Text style={styles.link}>Back to passphrase</Text>
              </Pressable>
            </>
          )}

          {/* ── READY ──────────────────────────────────────────────── */}
          {screen === 'ready' && (
            <>
              <View style={{ paddingTop: 24, gap: 8, alignItems: 'center' }}>
                <Text style={[fontStyles.h3, styles.heading]}>Encryption is on</Text>
                <Text style={styles.body}>
                  Your journal is unlocked on this device and opens normally. Entries are protected
                  everywhere else.
                </Text>
              </View>

              <Button label="Done" onPress={safeBack} />

              <Pressable
                onPress={async () => { await Vault.lockThisDevice(userId); setScreen('unlock'); }}
                style={[styles.centerLink]}
              >
                <Text style={[styles.link, { color: DANGER }]}>Lock journal on this device</Text>
              </Pressable>

              <Pressable
                onPress={() => { setError(null); setRegenPass(''); setScreen('regen'); }}
                style={[styles.centerLink, { marginTop: -7 }]}
              >
                <Text style={styles.link}>Generate new recovery key</Text>
              </Pressable>
            </>
          )}

          {/* ── REGENERATE RECOVERY KEY ────────────────────────────── */}
          {screen === 'regen' && (
            <>
              <Text style={[fontStyles.h3, styles.heading]}>New recovery key</Text>
              <Text style={styles.body}>
                Enter your passphrase to confirm, and we&apos;ll issue a fresh recovery key.
                Your old recovery key stops working immediately — the new one is shown once,
                so save it somewhere safe.
              </Text>

              <View style={styles.field}>
                <Text style={fontStyles.label}>PASSPHRASE</Text>
                <TextInput
                  style={styles.input}
                  value={regenPass}
                  onChangeText={setRegenPass}
                  placeholder="your passphrase"
                  placeholderTextColor={COLORS.Placeholder}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleRegenerate}
                />
              </View>

              {error && <Text style={styles.errorText}>{error}</Text>}

              <Button
                label={busy ? 'Generating…' : 'Generate new recovery key'}
                disabled={!regenPass || busy}
                onPress={handleRegenerate}
              />

              <Pressable onPress={() => { setError(null); setScreen('ready'); }} style={styles.centerLink}>
                <Text style={styles.link}>Cancel</Text>
              </Pressable>
            </>
          )}

        </ScrollView>
      </PageContainer>
    </AppLinearGradient>
  );
}

// A button styled exactly like the Settings page rows: ShadowBox + Pressable + body1.
function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <ShadowBox
      contentBorderRadius={20}
      shadowBorderRadius={20}
      contentBackgroundColor={disabled ? BUTTON_COLORS.Quiet : ACCENT}
      style={{ opacity: disabled ? 0.6 : 1 }}
    >
      <Pressable
        onPress={disabled ? undefined : onPress}
        disabled={disabled}
        style={{ paddingVertical: 5, paddingHorizontal: 15, flex: 1, alignItems: 'center' }}
      >
        <Text style={fontStyles.bodySmall}>{label}</Text>
      </Pressable>
    </ShadowBox>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 30, paddingBottom: 60, gap: 20 },
  heading: { textAlign: 'center' },
  body: { ...fontStyles.bodyLight, lineHeight: 22, color: '#333', textAlign: 'center' },
  field: { gap: 8 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: {
    ...fontStyles.bodySmall,
    color: '#000',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: BUTTON_COLORS.Save,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  mono: { fontFamily: MONO_FONT, letterSpacing: 1 },
  hint: { fontFamily: 'label', fontSize: 12 },
  note: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: BUTTON_COLORS.Save,
    borderRadius: 20,
    padding: 14,
  },
  noteText: { ...fontStyles.bodyLightSmall, fontSize: 13.5, lineHeight: 20, color: '#6b6678' },
  errorText: { ...fontStyles.bodyLightSmall, color: DANGER, textAlign: 'center' },
  recovery: { fontFamily: MONO_FONT, fontSize: 16, lineHeight: 26, letterSpacing: 1, textAlign: 'center', padding: 18, color: '#000' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: ACCENT },
  checkmark: { ...fontStyles.bodySmall, color: '#fff' },
  link: { fontFamily: 'label', fontSize: 13, color: ACCENT },
  centerLink: { alignSelf: 'center', paddingVertical: 8 },
});
