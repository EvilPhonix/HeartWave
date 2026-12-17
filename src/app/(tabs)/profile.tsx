import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { heartWaveCodeFor } from '@/core/heartwaveCode';
import { useCopyHeartWaveCode } from '@/hooks/useCopyHeartWaveCode';
import { useNow } from '@/hooks/useNow';
import { pickAndPreparePhoto, type SelectedPhoto } from '@/lib/photos';
import { useAppStore } from '@/store/appStore';
import {
  useAllIncomingLikeViews,
  useNearbyPeerViews,
} from '@/store/useSelectors';
import {
  Avatar,
  Button,
  Screen,
  SectionLabel,
  Sheet,
  photoDataUri,
} from '@/ui/components';
import { colors, fonts, glow, gradients, radius } from '@/ui/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const mode = useAppStore((state) => state.settings.mode);
  const likes = useAppStore((state) => state.likes);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const incoming = useAllIncomingLikeViews();
  const now = useNow(10_000);
  const peers = useNearbyPeerViews(now);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.displayName ?? '');
  const [photoBase64, setPhotoBase64] = useState<string | null>(
    profile?.photoBase64 ?? null
  );
  const [photoMime, setPhotoMime] = useState<string | null>(profile?.photoMime ?? null);
  const [photoPreviewUri, setPhotoPreviewUri] = useState<string | null>(
    photoDataUri(profile?.photoBase64, profile?.photoMime)
  );
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ownCode = useMemo(
    () => (profile ? heartWaveCodeFor(profile.userId) : null),
    [profile]
  );
  const { copied, copy } = useCopyHeartWaveCode(ownCode);

  if (!profile) {
    return <Redirect href="/onboarding" />;
  }

  const mutualCount = incoming.filter((like) => like.mutual).length;
  const outgoingCount = Object.keys(likes).length;
  const nearbyCount = peers.length;

  const beginEdit = () => {
    setName(profile.displayName);
    setPhotoBase64(profile.photoBase64);
    setPhotoMime(profile.photoMime);
    setPhotoPreviewUri(photoDataUri(profile.photoBase64, profile.photoMime));
    setError(null);
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setError(null);
  };

  const handlePhoto = async () => {
    setPhotoBusy(true);
    setError(null);
    try {
      const result: SelectedPhoto | null = await pickAndPreparePhoto();
      if (result) {
        setPhotoBase64(result.base64);
        setPhotoMime(result.mime);
        setPhotoPreviewUri(result.previewUri);
      }
    } catch (photoError) {
      setError(
        photoError instanceof Error
          ? photoError.message
          : 'That photo could not be prepared. Try another one.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    setPhotoBase64(null);
    setPhotoMime(null);
    setPhotoPreviewUri(null);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Add a name so nearby people know who they are liking.');
      return;
    }
    updateProfile({
      displayName: trimmed,
      photoBase64,
      photoMime: photoBase64 ? photoMime : null,
    });
    setEditing(false);
    setError(null);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
  };

  return (
    <Screen bottomPadding={0}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>Your card</Text>
          <Text style={styles.title}>Profile</Text>
        </View>
        {!editing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={beginEdit}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
          >
            <Ionicons name="pencil" size={13} color={colors.text} />
            <Text style={styles.editLabel}>Edit</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel editing"
            onPress={cancelEdit}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
          >
            <Text style={styles.editLabel}>Cancel</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.subtitle}>
        A small introduction for the people close enough to find you.
      </Text>

      <Sheet>
        {!editing ? (
          <>
            <View style={styles.identityCard}>
              <LinearGradient
                colors={gradients.card}
                start={{ x: 0.05, y: 0 }}
                end={{ x: 0.95, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.identityTop}>
                <View style={styles.avatarShell}>
                  <Avatar
                    name={profile.displayName}
                    photoBase64={profile.photoBase64}
                    photoMime={profile.photoMime}
                    size={104}
                    ring
                    style={glow.coral}
                  />
                  <View style={styles.avatarSticker}>
                    <Ionicons name="heart" size={11} color={colors.onAccent} />
                  </View>
                </View>

                <View style={styles.identityCopy}>
                  <Text style={styles.profileName}>{profile.displayName}</Text>
                  <Text style={styles.profileMeta}>
                    This is what nearby phones see while you are in range.
                  </Text>
                  <View style={styles.visiblePill}>
                    <View style={styles.visibleDot} />
                    <Text style={styles.visibleLabel}>In Bluetooth range only</Text>
                  </View>
                </View>
              </View>

              <View style={styles.identityRule} />

              <View style={styles.identityFootRow}>
                <Ionicons name="bluetooth" size={14} color={colors.primary} />
                <Text style={styles.identityFootText}>
                  Shared over Bluetooth with nearby phones while HeartWave is running.
                  No account, no server, no cloud copy.
                </Text>
              </View>
            </View>

            <View style={styles.statsStrip}>
              <Stat value={incoming.length} label="likes" />
              <Stat value={mutualCount} label="matches" />
              <Stat value={outgoingCount} label="liked" />
              <Stat value={nearbyCount} label="nearby" />
            </View>

            <SectionLabel>Your HeartWave code</SectionLabel>
            <View style={styles.codeCard}>
              <View style={styles.codeIcon}>
                <Ionicons name="heart" size={18} color={colors.primaryBright} />
              </View>
              <Text style={styles.codeValue} selectable>
                {ownCode ?? 'Code unavailable'}
              </Text>
              <Text style={styles.codeHint}>
                Let someone add you before you meet. The code holds only your random
                HeartWave ID — no name or photo.
              </Text>
              <View style={styles.codeActions}>
                <Button
                  label={copied ? 'Copied' : 'Copy code'}
                  icon={copied ? 'checkmark' : 'copy-outline'}
                  variant="soft"
                  compact
                  disabled={!ownCode}
                  onPress={() => void copy()}
                  style={styles.codeButton}
                />
                <Button
                  label="Add a crush"
                  icon="person-add-outline"
                  compact
                  onPress={() => router.push('/add-crush')}
                  style={styles.codeButton}
                />
              </View>
            </View>

            <SectionLabel>Just for you</SectionLabel>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Admirers"
              onPress={() => router.navigate('/admirers')}
              style={({ pressed }) => [styles.linkCard, pressed && styles.pressed]}
            >
              <View style={styles.linkIcon}>
                <Ionicons name="heart-circle-outline" size={22} color={colors.primaryBright} />
              </View>
              <View style={styles.linkCopy}>
                <Text style={styles.linkTitle}>Who likes you</Text>
                <Text style={styles.linkText}>
                  {incoming.length > 0
                    ? `${incoming.length} ${incoming.length === 1 ? 'like' : 'likes'} · ${mutualCount} revealed`
                    : 'No likes yet. Your secret admirers stay hidden.'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
            </Pressable>

            <View style={styles.privacyNote}>
              <View style={styles.privacyIcon}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.success} />
              </View>
              <View style={styles.privacyCopy}>
                <Text style={styles.privacyTitle}>What leaves this phone</Text>
                <Text style={styles.privacyText}>
                  {mode === 'open'
                    ? 'Nearby HeartWave phones can receive a rotating token, your random HeartWave ID, a first-name-and-photo discovery card, and whether you liked them. Your full profile unlocks only after you both like each other. Nothing goes to a server.'
                    : 'Nearby HeartWave phones can receive a rotating token, your random HeartWave ID, and whether you liked them. Your name and photo are only sent after you both like each other. Nothing goes to a server.'}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.editCard}>
            <View style={styles.editPhotoRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change profile photo"
                onPress={() => void handlePhoto()}
                style={({ pressed }) => [styles.editPhoto, pressed && styles.pressed]}
              >
                {photoPreviewUri ? (
                  <Image source={{ uri: photoPreviewUri }} style={styles.photoImage} />
                ) : (
                  <View style={styles.photoEmpty}>
                    <Ionicons
                      name={photoBusy ? 'hourglass-outline' : 'camera-outline'}
                      size={24}
                      color={colors.primaryBright}
                    />
                  </View>
                )}
                <View style={styles.photoAdd}>
                  <Ionicons name="add" size={13} color={colors.onAccent} />
                </View>
              </Pressable>

              <View style={styles.editPhotoCopy}>
                <Text style={styles.editPhotoTitle}>Make it feel like you.</Text>
                <Text style={styles.editPhotoHint}>
                  A photo is optional. It is resized to a small JPEG and shared according
                  to your discovery mode.
                </Text>
                {photoPreviewUri ? (
                  <Pressable
                    onPress={removePhoto}
                    accessibilityRole="button"
                    accessibilityLabel="Remove photo"
                    style={styles.removeButton}
                  >
                    <Text style={styles.removeLabel}>Remove photo</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.nameField}>
              <Text style={styles.label}>Your name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.input}
                maxLength={30}
                autoCapitalize="words"
                autoCorrect={false}
                selectionColor={colors.primary}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.inputHint}>
                {mode === 'open'
                  ? 'Shown on your Open-mode discovery card and after a match.'
                  : 'Only shared after a mutual like in Crush mode.'}
              </Text>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button
              label="Save my card"
              icon="checkmark"
              onPress={() => void handleSave()}
            />
            <Text style={styles.saveHint}>
              Your card refreshes the next time someone nearby connects.
            </Text>
          </View>
        )}
      </Sheet>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerCopy: { flex: 1 },
  kicker: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
    maxWidth: 360,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 2,
  },
  editLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
  },
  identityCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 20,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: colors.surface,
    ...glow.card,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17,
  },
  avatarShell: {
    position: 'relative',
  },
  avatarSticker: {
    position: 'absolute',
    right: -2,
    bottom: 3,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityCopy: { flex: 1, gap: 5 },
  profileName: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    letterSpacing: -0.4,
  },
  profileMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  visiblePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 3,
    borderWidth: 1,
    borderColor: colors.successSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: colors.successSoft,
  },
  visibleDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  visibleLabel: {
    color: colors.success,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
  },
  identityRule: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 17,
    marginBottom: 13,
  },
  identityFootRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  identityFootText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
    marginBottom: 25,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingVertical: 11,
    paddingHorizontal: 4,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statValue: {
    color: colors.primaryBright,
    fontFamily: fonts.displaySemi,
    fontSize: 23,
    lineHeight: 27,
  },
  statLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.1,
  },
  codeCard: {
    alignItems: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 10,
    marginBottom: 25,
  },
  codeIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  codeValue: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    letterSpacing: 1,
    textAlign: 'center',
  },
  codeHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 300,
  },
  codeActions: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: 8,
    marginTop: 2,
  },
  codeButton: {
    flex: 1,
    paddingHorizontal: 10,
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 14,
    marginBottom: 25,
  },
  linkIcon: {
    width: 41,
    height: 41,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkCopy: { flex: 1, gap: 3 },
  linkTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  linkText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  privacyNote: {
    flexDirection: 'row',
    gap: 11,
    alignItems: 'flex-start',
    paddingTop: 17,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderStyle: 'dashed',
  },
  privacyIcon: {
    width: 34,
    height: 34,
    borderRadius: 13,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCopy: { flex: 1, gap: 3 },
  privacyTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
  privacyText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  editCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 20,
    gap: 16,
  },
  editPhotoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  editPhoto: {
    width: 88,
    height: 88,
    borderRadius: 29,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
  },
  photoImage: { width: '100%', height: '100%' },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryFaint,
  },
  photoAdd: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPhotoCopy: { flex: 1, gap: 4 },
  editPhotoTitle: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    letterSpacing: -0.2,
  },
  editPhotoHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  removeButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
  },
  removeLabel: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  nameField: { gap: 4 },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  input: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 17,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    paddingVertical: 9,
  },
  inputHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 17,
  },
  saveHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  pressed: { opacity: 0.82 },
});
