import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import {
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  getAlarmNotificationStatus,
  prepareAlarmNotifications,
} from '@/alarm/notifications';
import {
  getNearbyPermissionState,
  requestNearbyPermissions,
} from '@/ble/bleEngine';
import type { ConsentState, DiscoveryMode } from '@/core/types';
import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { pickAndPreparePhoto, type SelectedPhoto } from '@/lib/photos';
import { useAppStore } from '@/store/appStore';
import {
  Button,
  Card,
  Screen,
  StatusPill,
} from '@/ui/components';
import { DiscoveryModePicker } from '@/ui/DiscoveryModePicker';
import { HeartSeal } from '@/ui/HeartSeal';
import { colors, fonts, gradients, radius } from '@/ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
type OnboardingStep = 'promise' | 'age' | 'mode' | 'permissions' | 'profile';
type PermissionStatus = 'granted' | 'missing' | 'blocked' | 'unsupported' | 'loading';

const STEP_ORDER: OnboardingStep[] = ['promise', 'age', 'mode', 'permissions', 'profile'];

const PROMISES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'radio-outline',
    title: 'Nearby only',
    text: 'Uses Bluetooth to find other HeartWave phones around you. No GPS and no location history.',
  },
  {
    icon: 'eye-off-outline',
    title: 'Crush mode shares less',
    text: 'In Crush mode, names and photos are not sent before a mutual like. One-sided likes are masked in the app; Bluetooth messages are not encrypted.',
  },
  {
    icon: 'phone-portrait-outline',
    title: 'Stored locally',
    text: 'Your profile and likes are stored on this phone. Nearby sharing follows your discovery mode; erase local data in Settings.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Adults 18+ only',
    text: 'HeartWave is for adults. The next step confirms your age before anything is set up.',
  },
];

function initialStepFor(consent: ConsentState): OnboardingStep {
  if (consent.privacyAcceptedAt == null) {
    return 'promise';
  }
  if (consent.ageConfirmedAt == null) {
    return 'age';
  }
  return 'mode';
}

function permissionPill(status: PermissionStatus): {
  label: string;
  tone: 'neutral' | 'active' | 'warning' | 'danger';
} {
  switch (status) {
    case 'granted':
      return { label: 'Allowed', tone: 'active' };
    case 'missing':
      return { label: 'Not allowed yet', tone: 'warning' };
    case 'blocked':
      return { label: 'Blocked in settings', tone: 'danger' };
    case 'unsupported':
      return { label: 'Needs Android app', tone: 'neutral' };
    default:
      return { label: 'Checking', tone: 'neutral' };
  }
}

export default function OnboardingScreen() {
  const hydrated = useStoreHydrated();
  const profile = useAppStore((state) => state.profile);

  if (!hydrated) {
    return null;
  }
  if (profile) {
    return <Redirect href="/nearby" />;
  }
  return <OnboardingFlow />;
}

function OnboardingFlow() {
  const router = useRouter();
  const consent = useAppStore((state) => state.consent);
  const settings = useAppStore((state) => state.settings);
  const createProfile = useAppStore((state) => state.createProfile);
  const acceptPrivacyPromise = useAppStore((state) => state.acceptPrivacyPromise);
  const confirmAge = useAppStore((state) => state.confirmAge);
  const setSetting = useAppStore((state) => state.setSetting);

  const [step, setStep] = useState<OnboardingStep>(() => initialStepFor(consent));
  const [underage, setUnderage] = useState(false);
  const [mode, setMode] = useState<DiscoveryMode>(settings.mode);

  const [nearbyStatus, setNearbyStatus] = useState<PermissionStatus>('loading');
  const [notifyStatus, setNotifyStatus] = useState<PermissionStatus>('loading');
  const [requestingNearby, setRequestingNearby] = useState(false);
  const [requestingNotify, setRequestingNotify] = useState(false);

  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickingPhoto, setPickingPhoto] = useState(false);

  const stepIndex = STEP_ORDER.indexOf(step);
  const trimmedName = name.trim();
  const canContinue = trimmedName.length > 0;
  const previewUri = photo ? photo.previewUri : null;

  const goBack = useCallback(() => {
    setUnderage(false);
    setStep((current) => {
      const index = STEP_ORDER.indexOf(current);
      return index > 0 ? STEP_ORDER[index - 1] : current;
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (STEP_ORDER.indexOf(step) === 0) {
        return false;
      }
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [goBack, step]);

  // Read permission state when the step opens, and refresh it when the person
  // comes back from Android system settings.
  useEffect(() => {
    if (step !== 'permissions') {
      return;
    }
    let active = true;
    const refresh = async () => {
      const [nearby, alerts] = await Promise.all([
        getNearbyPermissionState(),
        getAlarmNotificationStatus(),
      ]);
      if (!active) {
        return;
      }
      setNearbyStatus(nearby);
      setNotifyStatus(alerts);
    };
    void refresh();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void refresh();
      }
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [step]);

  const handleAcceptPromise = () => {
    acceptPrivacyPromise();
    void Haptics.selectionAsync().catch(() => undefined);
    setStep('age');
  };

  const handleConfirmAge = () => {
    confirmAge();
    setUnderage(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
    setStep('mode');
  };

  const handleUnderage = () => {
    setUnderage(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => undefined
    );
  };

  const handleModeContinue = () => {
    setSetting('mode', mode);
    void Haptics.selectionAsync().catch(() => undefined);
    setStep('permissions');
  };

  const handleRequestNearby = async () => {
    setRequestingNearby(true);
    try {
      const next = await requestNearbyPermissions();
      setNearbyStatus(next);
      if (next === 'granted') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => undefined
        );
      }
    } finally {
      setRequestingNearby(false);
    }
  };

  const handleRequestNotify = async () => {
    setRequestingNotify(true);
    try {
      const result = await prepareAlarmNotifications();
      if (result === 'unsupported') {
        setNotifyStatus('unsupported');
      } else if (result === 'granted') {
        setNotifyStatus('granted');
        void Haptics.selectionAsync().catch(() => undefined);
      } else {
        setNotifyStatus(await getAlarmNotificationStatus());
      }
    } finally {
      setRequestingNotify(false);
    }
  };

  const openSystemSettings = () => {
    void Linking.openSettings().catch(() => undefined);
  };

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

  const handleCreateProfile = async () => {
    if (!canContinue) {
      return;
    }
    setError(null);
    createProfile({
      displayName: trimmedName,
      photoBase64: photo?.base64 ?? null,
      photoMime: photo?.mime ?? null,
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
    router.replace('/nearby');
  };

  return (
    <Screen key={step} bottomPadding={28} brand={false}>
      <View style={styles.topBar}>
        {stepIndex > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={goBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}
        <Text style={styles.topWordmark}>HeartWave</Text>
        <Text style={styles.stepCount}>
          {stepIndex + 1} / {STEP_ORDER.length}
        </Text>
      </View>

      <View
        style={styles.progressRow}
        accessibilityLabel={`Step ${stepIndex + 1} of ${STEP_ORDER.length}`}
      >
        {STEP_ORDER.map((item, index) => (
          <View
            key={item}
            style={[
              styles.progressSegment,
              index <= stepIndex && styles.progressSegmentActive,
            ]}
          />
        ))}
      </View>

      {step === 'promise' ? (
        <>
          <View style={styles.promiseHero}>
            <HeartSeal size={104} />
          </View>
          <Text style={styles.kicker}>The HeartWave promise</Text>
          <Text style={styles.title}>
            Close hearts.{'\n'}No cloud.{' '}
            <Text style={styles.titleAccent}>No noise.</Text>
          </Text>
          <Text style={styles.subtitle}>
            HeartWave works phone-to-phone over Bluetooth. No account, no servers,
            no ads.
          </Text>

          <Card style={styles.promiseCard}>
            {PROMISES.map((item, index) => (
              <View key={item.title}>
                {index > 0 ? <View style={styles.rule} /> : null}
                <View style={styles.promiseRow}>
                  <View style={styles.promiseIcon}>
                    <Ionicons name={item.icon} size={18} color={colors.primaryBright} />
                  </View>
                  <View style={styles.promiseCopy}>
                    <Text style={styles.promiseTitle}>{item.title}</Text>
                    <Text style={styles.promiseText}>{item.text}</Text>
                  </View>
                </View>
              </View>
            ))}
          </Card>

          <Button
            label="I understand"
            icon="checkmark"
            onPress={handleAcceptPromise}
            style={styles.cta}
          />
          <Text style={styles.footnote}>
            Next, we will confirm your age and how you want to be discovered.
          </Text>
        </>
      ) : null}

      {step === 'age' ? (
        underage ? (
          <>
            <View style={styles.stepIcon}>
              <Ionicons name="lock-closed-outline" size={30} color={colors.primaryBright} />
            </View>
            <Text style={styles.kicker}>Age check</Text>
            <Text style={styles.title}>You need to be 18 or older.</Text>
            <Text style={styles.subtitle}>
              HeartWave is only for adults. Close the app and come back when you are 18.
            </Text>
            <Button
              label="Go back"
              icon="arrow-back"
              variant="soft"
              onPress={() => setUnderage(false)}
              style={styles.cta}
            />
          </>
        ) : (
          <>
            <View style={styles.stepIcon}>
              <Ionicons
                name="shield-checkmark-outline"
                size={30}
                color={colors.primaryBright}
              />
            </View>
            <Text style={styles.kicker}>Age check</Text>
            <Text style={styles.title}>Are you 18 or older?</Text>
            <Text style={styles.subtitle}>
              HeartWave is a nearby crush and dating app for adults. Everyone confirms
              their age before setting up a profile.
            </Text>
            <Card style={styles.noteCard}>
              <Text style={styles.noteText}>
                HeartWave does not knowingly let anyone under 18 create a profile or
                appear in nearby discovery.
              </Text>
            </Card>
            <Button
              label="Yes, I'm 18 or older"
              icon="checkmark-circle-outline"
              onPress={handleConfirmAge}
              style={styles.cta}
            />
            <Button
              label="No, I'm under 18"
              variant="ghost"
              onPress={handleUnderage}
              style={styles.secondaryCta}
            />
          </>
        )
      ) : null}

      {step === 'mode' ? (
        <>
          <Text style={styles.kicker}>Discovery mode</Text>
          <Text style={styles.title}>How should nearby hearts find you?</Text>
          <Text style={styles.subtitle}>
            Choose how HeartWave introduces you nearby. You can change this later in
            Settings.
          </Text>
          <DiscoveryModePicker value={mode} onChange={setMode} />
          <Button
            label={
              mode === 'crush'
                ? 'Continue with Crush mode'
                : 'Continue with Open mode'
            }
            icon="arrow-forward"
            onPress={handleModeContinue}
            style={styles.cta}
          />
        </>
      ) : null}

      {step === 'permissions' ? (
        <>
          <Text style={styles.kicker}>Permissions</Text>
          <Text style={styles.title}>Let HeartWave hear nearby hearts.</Text>
          <Text style={styles.subtitle}>
            HeartWave needs Bluetooth to discover other phones around you.
            Notifications are optional, so alarms can reach you while your phone is in
            your pocket.
          </Text>

          <PermissionCard
            icon="bluetooth"
            title="Nearby discovery"
            required
            description={
              Platform.OS === 'web'
                ? 'Nearby discovery needs the HeartWave Android app. You can still try Demo mode after setup.'
                : 'Uses Bluetooth to scan for HeartWave phones and make your phone discoverable. No GPS or location history.'
            }
            status={nearbyStatus}
            busy={requestingNearby}
            onAllow={() => void handleRequestNearby()}
            onOpenSettings={openSystemSettings}
          />

          <PermissionCard
            icon="notifications-outline"
            title="Pocket alerts"
            description={
              Platform.OS === 'web'
                ? 'Nearby alarm notifications and the ongoing listening notice need the HeartWave Android app.'
                : 'Lets HeartWave alert you when a nearby like arrives, even with the screen off or the app closed.'
            }
            status={notifyStatus}
            busy={requestingNotify}
            onAllow={() => void handleRequestNotify()}
            onOpenSettings={openSystemSettings}
          />

          {nearbyStatus !== 'loading' &&
          nearbyStatus !== 'granted' &&
          nearbyStatus !== 'unsupported' ? (
            <View style={styles.permissionNote}>
              <Ionicons
                name="information-circle-outline"
                size={15}
                color={colors.textMuted}
              />
              <Text style={styles.permissionNoteText}>
                You can continue now and allow Bluetooth later in Settings. Nearby
                discovery stays off until you do.
              </Text>
            </View>
          ) : null}

          <Button
            label="Continue"
            icon="arrow-forward"
            onPress={() => setStep('profile')}
            style={styles.cta}
          />
        </>
      ) : null}

      {step === 'profile' ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <Text style={styles.kicker}>Your card</Text>
          <Text style={styles.title}>Make your HeartWave card.</Text>
          <Text style={styles.subtitle}>
            {mode === 'crush'
              ? "You're in Crush mode. Your name and photo are only revealed after a mutual like."
              : "You're in Open mode. Your first name and photo appear on a nearby discovery card until you match."}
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
                    colors={gradients.coralSoft}
                    style={styles.photoFallback}
                  >
                    <Ionicons
                      name={pickingPhoto ? 'hourglass-outline' : 'camera-outline'}
                      size={25}
                      color={colors.primaryBright}
                    />
                  </LinearGradient>
                )}
                <View style={styles.photoBadge}>
                  <Ionicons name="add" size={14} color={colors.onAccent} />
                </View>
              </Pressable>

              <View style={styles.photoCopy}>
                <Text style={styles.photoTitle}>
                  {previewUri ? 'Looking good' : 'Add a photo'}
                </Text>
                <Text style={styles.photoHint}>
                  {mode === 'crush'
                    ? 'Optional. Only a crush who likes you back will see it.'
                    : 'Optional. Shown on your nearby card until you both match.'}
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

            <Text style={styles.label}>Your name</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={
                  mode === 'open'
                    ? 'First name or nickname'
                    : 'What should nearby hearts call you?'
                }
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                maxLength={30}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={() => void handleCreateProfile()}
                selectionColor={colors.primary}
              />
              <Text style={styles.counter}>{name.length}/30</Text>
            </View>
            <Text style={styles.nameHint}>
              Kept on this phone. Never uploaded.
            </Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {Platform.OS === 'web' ? (
              <Text style={styles.webNote}>
                Bluetooth discovery needs the HeartWave Android app. You can still
                explore Demo mode after setup.
              </Text>
            ) : null}
          </Card>

          <Button
            label="Enter HeartWave"
            icon="heart"
            onPress={() => void handleCreateProfile()}
            disabled={!canContinue}
            style={styles.cta}
          />

          <View style={styles.privacyRow}>
            <Ionicons
              name="shield-checkmark-outline"
              size={14}
              color={colors.textMuted}
            />
            <Text style={styles.privacy}>
              You can edit your card or erase everything later in Settings.
            </Text>
          </View>
        </KeyboardAvoidingView>
      ) : null}
    </Screen>
  );
}

function PermissionCard({
  icon,
  title,
  description,
  required = false,
  status,
  busy,
  onAllow,
  onOpenSettings,
}: {
  icon: IconName;
  title: string;
  description: string;
  required?: boolean;
  status: PermissionStatus;
  busy: boolean;
  onAllow: () => void;
  onOpenSettings: () => void;
}) {
  const pill = permissionPill(status);
  const showAllow = status === 'missing';
  const showSettings = status === 'blocked';

  return (
    <View style={styles.permissionCard}>
      <View style={styles.permissionHead}>
        <View style={styles.permissionIcon}>
          <Ionicons name={icon} size={20} color={colors.primaryBright} />
        </View>
        <View style={styles.permissionCopy}>
          <View style={styles.permissionTitleRow}>
            <Text style={styles.permissionTitle}>{title}</Text>
            <Text style={required ? styles.requiredTag : styles.optionalTag}>
              {required ? 'Required' : 'Optional'}
            </Text>
          </View>
          <Text style={styles.permissionDescription}>{description}</Text>
        </View>
      </View>

      <View style={styles.permissionActionRow}>
        <StatusPill label={pill.label} tone={pill.tone} />
        {showAllow ? (
          <Button
            label={busy ? 'Asking…' : 'Allow'}
            icon="checkmark-circle-outline"
            compact
            variant="soft"
            disabled={busy}
            onPress={onAllow}
          />
        ) : showSettings ? (
          <Button
            label="Open settings"
            icon="settings-outline"
            compact
            variant="outline"
            onPress={onOpenSettings}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 14,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 48,
    height: 48,
  },
  topWordmark: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 21,
    letterSpacing: -0.2,
  },
  stepCount: {
    width: 48,
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.4,
    textAlign: 'right',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 26,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  progressSegmentActive: {
    backgroundColor: colors.primary,
  },
  promiseHero: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  kicker: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.6,
    marginTop: 8,
  },
  titleAccent: {
    color: colors.primary,
    fontFamily: fonts.displayItalic,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 12,
    marginBottom: 22,
    maxWidth: 400,
  },
  promiseCard: {
    padding: 18,
    borderColor: colors.border,
  },
  rule: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  promiseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  promiseIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promiseCopy: {
    flex: 1,
    gap: 3,
  },
  promiseTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    lineHeight: 19,
  },
  promiseText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  cta: {
    marginTop: 22,
  },
  secondaryCta: {
    marginTop: 10,
  },
  footnote: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 12,
  },
  stepIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  noteCard: {
    padding: 16,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  noteText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
  },
  permissionCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 16,
    gap: 14,
    marginBottom: 12,
  },
  permissionHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  permissionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCopy: {
    flex: 1,
    gap: 4,
  },
  permissionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  permissionTitle: {
    color: colors.text,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  requiredTag: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  optionalTag: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  permissionDescription: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  permissionActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  permissionNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 2,
    paddingHorizontal: 4,
  },
  permissionNoteText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  formCard: {
    padding: 18,
    gap: 14,
    borderColor: colors.border,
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
    backgroundColor: colors.primary,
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
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  removePhoto: {
    alignSelf: 'flex-start',
    marginTop: 3,
    minHeight: 48,
    justifyContent: 'center',
  },
  removePhotoLabel: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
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
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  nameHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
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
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 17,
    paddingHorizontal: 12,
  },
  privacy: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.82,
  },
});
