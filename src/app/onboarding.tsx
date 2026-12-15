import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { prepareAlarmNotifications } from '@/alarm/notifications';
import { pickAndPreparePhoto, type SelectedPhoto } from '@/lib/photos';
import { useAppStore } from '@/store/appStore';
import { Button, Card, Screen } from '@/ui/components';
import { colors, fonts, gradients, radius } from '@/ui/theme';

export default function OnboardingScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const createProfile = useAppStore((state) => state.createProfile);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickingPhoto, setPickingPhoto] = useState(false);

  if (profile) {
    return <Redirect href="/nearby" />;
  }

  const trimmedName = name.trim();
  const canContinue = trimmedName.length > 0;

  const handlePhoto = async () => {
    setError(null);
    setPickingPhoto(true);
    try {
      const result = await pickAndPreparePhoto();
      if (result) {
        setPhoto(result);
        void Haptics.selectionAsync().catch(() => undefined);
      }
    } catch (photoError) {
      setError(
        photoError instanceof Error
          ? photoError.message
          : 'That photo could not be prepared. Try another one.'
      );
    } finally {
      setPickingPhoto(false);
    }
  };

  const handleContinue = async () => {
    if (!canContinue) {
      return;
    }
    setError(null);
    createProfile({
      displayName: trimmedName,
      photoBase64: photo?.base64 ?? null,
      photoMime: photo?.mime ?? null,
    });
    // Pocket mode is on by default. Ask for notification permission here so the
    // ongoing "listening" notice and nearby alarm chimes are allowed to show.
    if (Platform.OS === 'android') {
      await prepareAlarmNotifications();
    }
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
    router.replace('/nearby');
  };

  const previewUri = photo ? photo.previewUri : null;

  return (
    <Screen bottomPadding={28} brand={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.header}>
          <View style={styles.mark}>
            <LinearGradient
              colors={gradients.rose}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <Ionicons name="heart" size={24} color={colors.white} />
          </View>
          <Text style={styles.wordmark}>LoveAlarm</Text>
          <Text style={styles.headerTag}>NO ACCOUNT · NO CLOUD · JUST NEARBY</Text>
        </View>

        <Text style={styles.title}>
          Let the right{'\n'}heart <Text style={styles.titleAccent}>find you.</Text>
        </Text>
        <Text style={styles.subtitle}>
          Share a little of yourself, then keep your phone close. When someone who likes
          you is nearby, LoveAlarm lets you know.
        </Text>

        <Card style={styles.formCard}>
          <View style={styles.photoRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose a profile photo"
              onPress={() => void handlePhoto()}
              style={({ pressed }) => [styles.photoPicker, pressed && styles.pressed]}
            >
              {previewUri ? (
                <Image source={{ uri: previewUri }} style={styles.photo} />
              ) : (
                <LinearGradient
                  colors={['rgba(255, 92, 138, 0.2)', 'rgba(255, 92, 138, 0.03)']}
                  style={styles.photoFallback}
                >
                  <Ionicons
                    name={pickingPhoto ? 'hourglass-outline' : 'camera-outline'}
                    size={25}
                    color={colors.roseBright}
                  />
                </LinearGradient>
              )}
              <View style={styles.photoBadge}>
                <Ionicons name="add" size={14} color={colors.white} />
              </View>
            </Pressable>

            <View style={styles.photoCopy}>
              <Text style={styles.photoTitle}>
                {previewUri ? 'Looking good' : 'Add a photo'}
              </Text>
              <Text style={styles.photoHint}>
                Optional. People in Bluetooth range see it on your nearby card. It is
                resized before it leaves your phone.
              </Text>
              {previewUri ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove photo"
                  onPress={() => setPhoto(null)}
                  style={styles.removePhoto}
                >
                  <Text style={styles.removePhotoLabel}>Remove photo</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.label}>YOUR NAME</Text>
          <View style={styles.inputRow}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="What should nearby hearts call you?"
              placeholderTextColor={colors.textDim}
              style={styles.input}
              maxLength={30}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => void handleContinue()}
              selectionColor={colors.rose}
            />
            <Text style={styles.counter}>{name.length}/30</Text>
          </View>
          <Text style={styles.nameHint}>
            This is only shared with phones physically near you.
          </Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {Platform.OS === 'web' ? (
            <Text style={styles.webNote}>
              Bluetooth discovery needs the LoveAlarm Android app. You can still
              explore Demo mode after setup.
            </Text>
          ) : null}
        </Card>

        <Button
          label="Enter LoveAlarm"
          icon="heart"
          onPress={() => void handleContinue()}
          disabled={!canContinue}
          style={styles.cta}
        />

        <View style={styles.privacyRow}>
          <Ionicons name="shield-checkmark-outline" size={14} color="rgba(255, 255, 255, 0.8)" />
          <Text style={styles.privacy}>
            The app keeps one-sided likes masked until you both choose each other.
          </Text>
        </View>

        <View style={styles.pills}>
          <PrivacyPill icon="radio-outline" label="Nearby only" />
          <PrivacyPill icon="cloud-offline-outline" label="Works offline" />
          <PrivacyPill icon="lock-closed-outline" label="Mutual reveal" />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function PrivacyPill({
  icon,
  label,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
}) {
  return (
    <View style={styles.pill}>
      <Ionicons name={icon} size={13} color={colors.roseBright} />
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  mark: {
    width: 54,
    height: 54,
    borderRadius: 19,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 27,
    marginTop: 12,
    letterSpacing: 0.2,
    textShadowColor: 'rgba(8, 62, 72, 0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  headerTag: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontFamily: fonts.bodySemi,
    fontSize: 8.5,
    letterSpacing: 1.8,
    marginTop: 8,
  },
  title: {
    color: colors.white,
    fontFamily: fonts.display,
    fontSize: 40,
    lineHeight: 47,
    letterSpacing: -0.6,
    textShadowColor: 'rgba(8, 62, 72, 0.22)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  titleAccent: {
    color: '#FFE7EE',
    fontFamily: fonts.displayItalic,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 22,
    marginTop: 14,
    marginBottom: 24,
    maxWidth: 340,
  },
  formCard: {
    padding: 18,
    gap: 14,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  photoRow: {
    flexDirection: 'row',
    gap: 15,
    alignItems: 'center',
  },
  photoPicker: {
    width: 84,
    height: 84,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.rose,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCopy: {
    flex: 1,
    gap: 4,
  },
  photoTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
  photoHint: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11.8,
    lineHeight: 17,
  },
  removePhoto: {
    alignSelf: 'flex-start',
    marginTop: 3,
  },
  removePhotoLabel: {
    color: colors.roseBright,
    fontFamily: fonts.bodySemi,
    fontSize: 11.5,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  label: {
    color: colors.textDim,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    paddingBottom: 9,
    gap: 10,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 16.5,
    paddingVertical: 5,
  },
  counter: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.5,
  },
  nameHint: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11.5,
    marginTop: -6,
  },
  error: {
    color: colors.danger,
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    lineHeight: 18,
  },
  webNote: {
    color: colors.warning,
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 17,
  },
  cta: {
    marginTop: 22,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 17,
    paddingHorizontal: 12,
  },
  privacy: {
    color: 'rgba(255, 255, 255, 0.82)',
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 17,
    flexShrink: 1,
  },
  pills: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 24,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  pillLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontFamily: fonts.bodyMedium,
    fontSize: 10.5,
  },
  pressed: {
    opacity: 0.82,
  },
});
