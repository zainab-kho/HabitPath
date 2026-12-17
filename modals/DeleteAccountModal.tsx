// @/modals/DeleteAccountModal.tsx
// the last step before deleting an account, opened from Settings. they have to type
// their email and password, so someone holding an unlocked phone can't do it in two taps.
// the password is checked with a normal sign-in, so supabase's limit on wrong guesses
// applies. then delete_my_account (supabase/delete-account.sql) removes their data and
// login, and signing out clears what this phone still has saved
import React, { useEffect, useState } from 'react';
import { Alert, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BUTTON_COLORS, COLORS } from '@/colors';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fontStyles, uiStyles } from '@/styles';
import ShadowBox from '@/ui/ShadowBox';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/* ============================================================================
   HELPERS
============================================================================ */

// turns a failed sign-in into something worth showing them. only a real wrong-password
// error says "incorrect"; anything else shows supabase's own reason, so it isn't mistaken for one
function errorMessageFor(error: { status?: number; code?: string; message?: string }): string {
  if (error.status === 429 || error.code === 'over_request_rate_limit') {
    return 'Too many tries. Wait a bit and try again.';
  }
  if (error.code === 'invalid_credentials') return 'That password is incorrect.';
  return `Could not check your password: ${error.message ?? 'unknown error'}`;
}

// every photo in this person's folder of the reward-photos bucket (uploads go to <user id>/<file>)
async function deleteRewardPhotos(userId: string): Promise<void> {
  try {
    // 100 at a time. stops when the folder is empty, or if nothing could be removed
    // (so a storage rule that blocks deletes can't loop forever)
    for (let round = 0; round < 50; round++) {
      const { data, error } = await supabase.storage.from('reward-photos').list(userId, { limit: 100 });
      if (error || !data || data.length === 0) return;
      const { data: removed, error: removeError } = await supabase.storage
        .from('reward-photos')
        .remove(data.map(file => `${userId}/${file.name}`));
      if (removeError || !removed || removed.length === 0) return;
    }
  } catch (err) {
    console.error('Error deleting wishlist photos:', err);
  }
}

/* ============================================================================
   MODAL
============================================================================ */

export default function DeleteAccountModal({ visible, onClose }: Props) {
  const { user, signOut } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // empty fields every time it opens
  useEffect(() => {
    if (!visible) return;
    setEmail('');
    setPassword('');
    setError(null);
    setDeleting(false);
  }, [visible]);

  const canDelete = !deleting && !!email.trim() && !!password;

  const handleDelete = async () => {
    if (!canDelete || !user?.email) return;
    setError(null);

    if (email.trim().toLowerCase() !== user.email.toLowerCase()) {
      setError("That email doesn't match this account.");
      return;
    }

    Keyboard.dismiss();
    setDeleting(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({ email: user.email, password });
    if (signInError) {
      setError(errorMessageFor(signInError));
      setDeleting(false);
      return;
    }

    // wishlist photos live in storage, not the database, so delete_my_account can't
    // reach them. remove this person's folder first (best effort: a failure here
    // doesn't stop the account from being deleted)
    await deleteRewardPhotos(user.id);

    const { error: deleteError } = await supabase.rpc('delete_my_account');
    if (deleteError) {
      console.error('Error deleting account:', deleteError);
      setError("Couldn't delete your account. Please try again.");
      setDeleting(false);
      return;
    }

    // the account is already gone, so a failed sign out here doesn't matter
    onClose();
    await signOut().catch(() => {});
    Alert.alert('Account deleted', 'Your account and all of your data have been deleted.');
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={deleting ? undefined : onClose} />

        <View style={styles.card}>
          <View style={styles.content}>
            <Text style={[fontStyles.h3, styles.centered]}>Delete Account</Text>
            <Text style={[fontStyles.bodySmall, styles.centered]}>
              This permanently deletes your account and everything in it: habits, paths, journal
              entries, notes, assignments and rewards. This can't be undone.
            </Text>
            <Text style={[fontStyles.label, styles.centered]}>
              Enter your email and password to confirm
            </Text>

            <TextInput
              style={uiStyles.inputField}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={COLORS.Placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
              autoComplete="email"
              editable={!deleting}
            />
            <TextInput
              style={uiStyles.inputField}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={COLORS.Placeholder}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="done"
              onSubmitEditing={handleDelete}
              editable={!deleting}
            />

            {!!error && <Text style={[fontStyles.caption, styles.error]}>{error}</Text>}
          </View>

          {/* cancel + delete, delete stays grey until both fields are filled in */}
          <View style={styles.footer}>
            <Pressable onPress={onClose} disabled={deleting} style={{ flex: 1 }}>
              <ShadowBox contentBackgroundColor={BUTTON_COLORS.Cancel} shadowBorderRadius={15}>
                <View style={styles.button}>
                  <Text style={[fontStyles.body, styles.centered]}>Cancel</Text>
                </View>
              </ShadowBox>
            </Pressable>
            <Pressable onPress={handleDelete} disabled={!canDelete} style={{ flex: 1 }}>
              <ShadowBox
                contentBackgroundColor={canDelete ? BUTTON_COLORS.Delete : BUTTON_COLORS.Disabled}
                shadowBorderRadius={15}
              >
                <View style={styles.button}>
                  <Text style={[fontStyles.body, styles.centered]}>{deleting ? 'Deleting...' : 'Delete'}</Text>
                </View>
              </ShadowBox>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // sits high on the screen so the keyboard doesn't cover the fields
  overlay: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 120,
    paddingHorizontal: 30,
    backgroundColor: COLORS.Backdrop,
  },
  card: {
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderRadius: 20,
    borderColor: BUTTON_COLORS.Delete,
  },
  content: {
    gap: 15,
    padding: 20,
  },
  centered: {
    textAlign: 'center',
  },
  error: {
    textAlign: 'center',
    color: BUTTON_COLORS.Delete,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    borderTopWidth: 1,
  },
  button: {
    paddingVertical: 6,
  },
});
