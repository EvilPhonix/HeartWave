import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { pickAndPreparePhoto, type SelectedPhoto } from '@/lib/photos';
import { useAppStore } from '@/store/appStore';
import { useAllIncomingLikeViews } from '@/store/useSelectors';
import {
  Avatar,
  Button,
  Screen,
  SectionLabel,
  Sheet,
  photoDataUri,
} from '@/ui/components';
import { colors, fonts, radius, shadow } from '@/ui/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const likes = useAppStore((state) => state.likes);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const incoming = useAllIncomingLikeViews();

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

  if (!profile) {
    return <Redirect href="/onboarding" />;
  }

  const mutualCount = incoming.filter((like) => like.mutual).length;
  const outgoingCount = Object.keys(likes).length;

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
          <Text style={styles.kicker}>THE CARD IN YOUR POCKET</Text>
          <Text style={styles.title}>You</Text>
        </View>
        {!editing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={beginEdit}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
          >
            <Ionicons name="pencil" size={13} color={colors.white} />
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
                colors={['#FFF5F8', '#FFFFFF', '#EFFBFD']}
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
                    style={shadow.rose}
                  />
                  <View style={styles.avatarSticker}>
                    <Ionicons name="heart" size={11} color={colors.white} />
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
                <Ionicons name="bluetooth" size={14} color={colors.tealDeep} />
                <Text style={styles.identityFootText}>
                  Shared only while LoveAlarm is open. No account, no server, no cloud
                  copy.
                </Text>
              </View>
            </View>

            <View style={styles.statsStrip}>
              <Stat value={incoming.length} label="likes" />
              <View style={styles.statDivider} />
              <Stat value={mutualCount} label="mutual" />
              <View style={styles.statDivider} />
              <Stat value={outgoingCount} label="you liked" />
            </View>

            <SectionLabel>Just for you</SectionLabel>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Manage who likes you"
              onPress={() => router.push('/manage-likes')}
              style={({ pressed }) => [styles.linkCard, pressed && styles.pressed]}
            >
              <View style={styles.linkIcon}>
                <Ionicons name="heart-circle-outline" size={22} color={colors.roseBright} />
              </View>
              <View style={styles.linkCopy}>
                <Text style={styles.linkTitle}>Who likes you</Text>
                <Text style={styles.linkText}>
                  {incoming.length > 0
                    ? `${incoming.length} ${incoming.length === 1 ? 'like' : 'likes'} · ${mutualCount} revealed`
                    : 'No likes yet. Your secret admirers stay hidden.'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textDim} />
            </Pressable>

            <View style={styles.privacyNote}>
              <View style={styles.privacyIcon}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.success} />
              </View>
              <View style={styles.privacyCopy}>
                <Text style={styles.privacyTitle}>What leaves this phone</Text>
                <Text style={styles.privacyText}>
                  Nearby LoveAlarm phones can receive your name, your resized photo, and
                  whether you liked them. Nothing goes to a server.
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
                      color={colors.roseBright}
                    />
                  </View>
                )}
                <View style={styles.photoAdd}>
                  <Ionicons name="add" size={13} color={colors.white} />
                </View>
              </Pressable>

              <View style={styles.editPhotoCopy}>
                <Text style={styles.editPhotoTitle}>Make it feel like you.</Text>
                <Text style={styles.editPhotoHint}>
                  A photo is optional. It is resized to a small JPEG before it is shared
                  nearby.
                </Text>
                {photoPreviewUri ? (
                  <Pressable onPress={removePhoto} accessibilityRole="button">
                    <Text style={styles.removeLabel}>Remove photo</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.nameField}>
              <Text style={styles.label}>YOUR NAME</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.input}
                maxLength={30}
                autoCapitalize="words"
                autoCorrect={false}
                selectionColor={colors.rose}
                placeholder="Your name"
                placeholderTextColor={colors.textDim}
              />
              <Text style={styles.inputHint}>
                Nearby phones receive this name over Bluetooth.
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
    color: 'rgba(255, 255, 255, 0.82)',
    fontFamily: fonts.bodySemi,
    fontSize: 9.5,
    letterSpacing: 2.2,
  },
  title: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -0.7,
    textShadowColor: 'rgba(8, 62, 72, 0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 326,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    marginBottom: 6,
  },
  editLabel: {
    color: colors.white,
    fontFamily: fonts.bodySemi,
    fontSize: 11.5,
  },
  identityCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.16)',
    padding: 20,
    overflow: 'hidden',
    marginBottom: 10,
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
    backgroundColor: colors.rose,
    borderWidth: 2,
    borderColor: colors.white,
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
    fontSize: 11.5,
    lineHeight: 17,
  },
  visiblePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 3,
    borderWidth: 1,
    borderColor: 'rgba(47, 157, 108, 0.18)',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: 'rgba(47, 157, 108, 0.06)',
  },
  visibleDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  visibleLabel: {
    color: colors.tealDeep,
    fontFamily: fonts.bodyMedium,
    fontSize: 9,
  },
  identityRule: {
    height: 1,
    backgroundColor: 'rgba(18, 46, 55, 0.07)',
    marginTop: 17,
    marginBottom: 13,
  },
  identityFootRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  identityFootText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.6,
    lineHeight: 16,
    flex: 1,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 12,
    marginBottom: 25,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  statValue: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 22,
  },
  statLabel: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 8.8,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  statDivider: {
    width: 1,
    height: 25,
    backgroundColor: colors.border,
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
    backgroundColor: 'rgba(255, 92, 138, 0.1)',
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
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.8,
    lineHeight: 16,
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
    backgroundColor: 'rgba(47, 157, 108, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCopy: { flex: 1, gap: 3 },
  privacyTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
  },
  privacyText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11.2,
    lineHeight: 17,
  },
  editCard: {
    borderRadius: 26,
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
    backgroundColor: 'rgba(255, 92, 138, 0.08)',
  },
  photoAdd: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: colors.rose,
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
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.8,
    lineHeight: 16,
  },
  removeLabel: {
    color: colors.roseBright,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  nameField: { gap: 4 },
  label: {
    color: colors.textDim,
    fontFamily: fonts.bodySemi,
    fontSize: 9.8,
    letterSpacing: 1.5,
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
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 17,
  },
  saveHint: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 16,
    textAlign: 'center',
  },
  pressed: { opacity: 0.82 },
});
