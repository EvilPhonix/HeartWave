import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { prepareAlarmNotifications } from '@/alarm/notifications';
import { restartBle } from '@/ble/bleEngine';
import {
  formatMinuteOfDay,
  isQuietHours,
  stepMinuteOfDay,
} from '@/core/likes';
import { useNow } from '@/hooks/useNow';
import { useAppStore } from '@/store/appStore';
import { useLiveIncomingCount, useNearbyPeerViews } from '@/store/useSelectors';
import {
  Button,
  Divider,
  Screen,
  SectionLabel,
  SettingRow,
  Sheet,
  StatusPill,
} from '@/ui/components';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { DiscoveryModePicker } from '@/ui/DiscoveryModePicker';
import { colors, fonts, gradients, radius, typography } from '@/ui/theme';

const QUIET_STEP_MINUTES = 30;

export default function SettingsScreen() {
  const router = useRouter();
  const now = useNow(10_000);
  const settings = useAppStore((state) => state.settings);
  const ble = useAppStore((state) => state.ble);
  const peers = useNearbyPeerViews(now);
  const incomingCount = useLiveIncomingCount(now);
  const setSetting = useAppStore((state) => state.setSetting);
  const setDemoMode = useAppStore((state) => state.setDemoMode);
  const simulateRing = useAppStore((state) => state.simulateRing);
  const resetProfile = useAppStore((state) => state.resetProfile);
  const blocked = useAppStore((state) => state.blocked);
  const unblockPeer = useAppStore((state) => state.unblockPeer);
  const blockedList = Object.values(blocked).sort((a, b) => b.blockedAt - a.blockedAt);
  const [resetOpen, setResetOpen] = useState(false);
  const [pocketBusy, setPocketBusy] = useState(false);
  const [pocketNote, setPocketNote] = useState<string | null>(null);

  const pocketSupported = Platform.OS === 'android';
  const pocketActive = pocketSupported && settings.backgroundAlerts;
  const paused = settings.discoveryPaused;
  const quietNow = isQuietHours(now, settings);
  const discoveryOff = settings.demoMode || paused;

  const status = settings.demoMode
    ? { label: 'Demo mode', tone: 'warning' as const }
    : paused
      ? { label: 'Paused', tone: 'warning' as const }
      : ble.phase === 'active'
        ? { label: 'Discovering', tone: 'active' as const }
        : ble.phase === 'starting'
          ? { label: 'Starting', tone: 'warning' as const }
          : ble.phase === 'idle'
            ? { label: 'Paused', tone: 'neutral' as const }
            : { label: 'Needs attention', tone: 'danger' as const };

  const handleDemo = (enabled: boolean) => {
    setDemoMode(enabled);
    void Haptics.selectionAsync().catch(() => undefined);
  };

  const handlePause = (enabled: boolean) => {
    setSetting('discoveryPaused', enabled);
    void Haptics.notificationAsync(
      enabled
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success
    ).catch(() => undefined);
  };

  const handleBackgroundAlerts = async (enabled: boolean) => {
    if (!enabled) {
      setPocketNote(null);
      setSetting('backgroundAlerts', false);
      return;
    }
    setPocketBusy(true);
    try {
      const permission = await prepareAlarmNotifications();
      if (permission === 'granted') {
        setPocketNote(
          'Android keeps an ongoing “listening” notification while pocket mode is on.'
        );
        setSetting('backgroundAlerts', true);
        return;
      }
      setPocketNote(
        permission === 'unsupported'
          ? 'Pocket mode needs the Android app.'
          : 'Notifications are blocked. Allow them in system settings, then try again.'
      );
      setSetting('backgroundAlerts', false);
    } finally {
      setPocketBusy(false);
    }
  };

  const stepQuiet = (which: 'start' | 'end', delta: number) => {
    const current = which === 'start' ? settings.quietStart : settings.quietEnd;
    const other = which === 'start' ? settings.quietEnd : settings.quietStart;
    const next = stepMinuteOfDay(current, delta);
    setSetting(which === 'start' ? 'quietStart' : 'quietEnd', next);
    // Keep the window non-empty: if both edges meet, move the other edge too.
    if (next === other) {
      const movedOther = stepMinuteOfDay(other, delta);
      setSetting(which === 'start' ? 'quietEnd' : 'quietStart', movedOther);
    }
    void Haptics.selectionAsync().catch(() => undefined);
  };

  const handleReset = () => {
    setResetOpen(true);
  };

  const confirmReset = () => {
    setResetOpen(false);
    resetProfile();
    router.replace('/onboarding');
  };

  return (
    <Screen bottomPadding={0}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>Your phone, your rules</Text>
          <Text style={styles.title}>Settings</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Choose how love interrupts you. Everything else stays on this phone.
      </Text>

      <Sheet>
        <View style={styles.statusPanel}>
          <LinearGradient
            colors={gradients.card}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.statusTop}>
            <View style={styles.statusIcon}>
              <Ionicons
                name={settings.demoMode ? 'flask' : paused ? 'pause' : 'bluetooth'}
                size={20}
                color={colors.primaryBright}
              />
            </View>
            <View style={styles.statusCopy}>
              <View style={styles.statusHeadingRow}>
                <Text style={styles.statusTitle}>
                  {settings.demoMode
                    ? 'Simulating nearby hearts'
                    : paused
                      ? 'Discovery is paused'
                      : ble.phase === 'active'
                        ? 'Sharing and listening'
                        : 'Nearby discovery is not active'}
                </Text>
                <StatusPill label={status.label} tone={status.tone} />
              </View>
              <Text style={styles.statusText}>
                {settings.demoMode
                  ? 'Real Bluetooth scanning and advertising are off until Demo mode is disabled.'
                  : paused
                    ? 'Nothing is scanned, shared, or advertised. Your profile and likes stay saved.'
                    : ble.error ??
                      (ble.phase === 'active'
                        ? settings.backgroundAlerts
                          ? 'Pocket mode keeps you discoverable with the screen off or HeartWave closed.'
                          : 'Bluetooth is scanning for HeartWave services and making you discoverable.'
                        : 'HeartWave reads people nearby only while this app is open in the foreground.')}
              </Text>
            </View>
          </View>

          <View style={styles.runtimeRow}>
            <RuntimeStat
              icon="radio-outline"
              value={discoveryOff ? 'Paused' : ble.scanning ? 'Scanning' : 'Off'}
              label="Scanner"
            />
            <RuntimeStat
              icon="megaphone-outline"
              value={discoveryOff ? 'Paused' : ble.advertising ? 'Visible' : 'Off'}
              label="Your card"
            />
            <RuntimeStat
              icon="people-outline"
              value={String(settings.demoMode ? peers.length : ble.nearbySeen)}
              label="In range"
            />
          </View>

          {!settings.demoMode && !paused && (ble.error || ble.phase !== 'active') ? (
            <Button
              label="Retry Bluetooth setup"
              icon="refresh"
              variant="soft"
              compact
              onPress={() => void restartBle()}
              style={styles.retryButton}
            />
          ) : null}

          {paused ? (
            <Button
              label="Resume discovery"
              icon="play"
              variant="soft"
              compact
              onPress={() => handlePause(false)}
              style={styles.retryButton}
            />
          ) : null}

          <View style={styles.foregroundNote}>
            <Ionicons
              name={pocketActive ? 'notifications' : 'moon-outline'}
              size={14}
              color={pocketActive ? colors.success : colors.warning}
            />
            <Text style={styles.foregroundText}>
              {!pocketSupported
                ? 'Nearby discovery and pocket mode run in the Android app.'
                : paused
                  ? 'Quick pause is on, so pocket mode is resting too. Resume when you are ready.'
                  : settings.backgroundAlerts
                    ? 'Pocket mode is on. Other phones can still find and ring you with the screen off or HeartWave closed.'
                    : 'Locking the phone or closing the app stops scanning, advertising, and alarms. Turn on Ring in your pocket to stay discoverable.'}
            </Text>
          </View>
        </View>

        <SectionLabel>Discovery</SectionLabel>
        <View style={[styles.group, paused && styles.pausedGroup]}>
          <SettingRow
            icon="pause-circle-outline"
            title="Quick pause"
            description={
              paused
                ? 'Discovery is paused. Nothing is scanned or advertised until you turn this off.'
                : 'Stop scanning and advertising immediately without erasing your profile or likes. Hold the radar for the same switch.'
            }
            value={settings.discoveryPaused}
            onChange={handlePause}
          />
          <Divider />
          <View style={styles.modeBlock}>
            <Text style={styles.modeLabel}>Discovery mode</Text>
            <DiscoveryModePicker
              value={settings.mode}
              onChange={(next) => setSetting('mode', next)}
            />
          </View>
        </View>

        <SectionLabel>Alerts</SectionLabel>
        <View style={styles.group}>
          <SettingRow
            icon="volume-high-outline"
            title="Alarm sound"
            description="Plays the HeartWave chime once when someone who likes you is close."
            value={settings.sound}
            onChange={(value) => setSetting('sound', value)}
          />
          <Divider />
          <SettingRow
            icon="phone-portrait-outline"
            title="Vibration"
            description="Heartbeat vibration with the alarm. Quiet hours and system settings still apply."
            value={settings.vibration}
            onChange={(value) => setSetting('vibration', value)}
          />
          <Divider />
          <SettingRow
            icon="moon-outline"
            title="Quiet hours"
            description={
              quietNow
                ? `Quiet right now. Sound and vibration rest until ${formatMinuteOfDay(settings.quietEnd)}.`
                : `Stay silent from ${formatMinuteOfDay(settings.quietStart)} to ${formatMinuteOfDay(settings.quietEnd)}. Likes still arrive.`
            }
            value={settings.quietHoursEnabled}
            onChange={(value) => setSetting('quietHoursEnabled', value)}
          />
          {settings.quietHoursEnabled ? (
            <>
              <Divider />
              <QuietTimeRow
                label="Starts"
                value={settings.quietStart}
                onChange={(delta) => stepQuiet('start', delta)}
                stepLabel="quiet hours start"
              />
              <Divider />
              <QuietTimeRow
                label="Ends"
                value={settings.quietEnd}
                onChange={(delta) => stepQuiet('end', delta)}
                stepLabel="quiet hours end"
              />
              <Text style={styles.quietHint}>
                11:00 PM to 7:00 AM is the default. Likes still animate on Nearby, just
                without sound or vibration.
              </Text>
            </>
          ) : null}
          <Divider />
          <View style={styles.previewRow}>
            <View style={styles.previewCopy}>
              <Text style={styles.previewTitle}>Hear it first</Text>
              <Text style={styles.previewText}>
                Plays the chime only on this phone. The heart animation shows on Nearby.
              </Text>
            </View>
            <Button
              label="Preview"
              compact
              variant="soft"
              onPress={() => simulateRing(settings.demoMode ? 'demo-mina' : undefined)}
            />
          </View>
        </View>

        <SectionLabel>Keep in your pocket</SectionLabel>
        <View style={styles.group}>
          <SettingRow
            icon="notifications-outline"
            title="Ring in your pocket"
            description={
              pocketSupported
                ? 'Keeps you discoverable and ringable with the screen off or the app closed. Android shows an ongoing notification.'
                : 'Android only. Without it, locking the phone stops scanning.'
            }
            value={settings.backgroundAlerts}
            onChange={(value) => void handleBackgroundAlerts(value)}
            disabled={!pocketSupported || pocketBusy || settings.demoMode || paused}
          />
          {pocketNote ? <Text style={styles.pocketNote}>{pocketNote}</Text> : null}
        </View>

        <SectionLabel>Try it alone</SectionLabel>
        <View style={[styles.group, settings.demoMode && styles.demoOn]}>
          <SettingRow
            icon="flask-outline"
            title="Demo mode"
            description="Adds simulated nearby people, secret likes, and a mutual match. Real Bluetooth discovery pauses."
            value={settings.demoMode}
            onChange={handleDemo}
          />
          {settings.demoMode ? (
            <>
              <Divider />
              <View style={styles.demoActions}>
                <View style={styles.demoCopy}>
                  <Text style={styles.demoTitle}>Ready to feel it?</Text>
                  <Text style={styles.demoText}>
                    {peers.length} simulated hearts · {incomingCount} nearby likes
                  </Text>
                </View>
                <Button
                  label="Test ring"
                  icon="heart"
                  compact
                  onPress={() => simulateRing('demo-mina')}
                />
              </View>
            </>
          ) : null}
        </View>

        <SectionLabel>Privacy & data</SectionLabel>
        <View style={styles.group}>
          <InfoRow
            icon="cloud-offline-outline"
            title="No servers, no accounts"
            text="Your profile and likes are stored in this app's local storage. Nothing is uploaded."
          />
          <Divider />
          <InfoRow
            icon="lock-closed-outline"
            title="Names stay on your phone"
            text="In Crush mode your name and photo are only sent after you both like each other. Open mode deliberately shares a first-name-and-photo discovery card. Nearby messages use rotating tokens."
          />
          <Divider />
          <InfoRow
            icon="bluetooth-outline"
            title="Proximity, not location"
            text="HeartWave uses Bluetooth signal strength as a rough distance hint. It does not request GPS or store location history."
          />
          <Divider />
          <InfoRow
            icon="trash-outline"
            title="Erase data"
            text="Remove your profile, consent, discovery mode, outgoing likes, incoming likes, nearby peers, block list, and rotating-token key from this device."
          />
          <Button
            label="Erase this phone's data"
            icon="trash-outline"
            variant="danger"
            compact
            onPress={handleReset}
            style={styles.resetButton}
          />
        </View>

        <SectionLabel>Blocked people</SectionLabel>
        <View style={styles.group}>
          {blockedList.length === 0 ? (
            <Text style={styles.blockedEmpty}>
              No one is blocked. Use the ban button on a nearby heart to block someone;
              their messages, likes, and profile requests are ignored here.
            </Text>
          ) : (
            blockedList.map((person, index) => (
              <View key={person.userId}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.blockedRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons name="ban-outline" size={17} color={colors.primaryBright} />
                  </View>
                  <View style={styles.blockedCopy}>
                    <Text style={styles.infoTitle}>{person.alias}</Text>
                    <Text style={styles.infoText}>Blocked · messages are ignored</Text>
                  </View>
                  <Button
                    label="Unblock"
                    compact
                    variant="soft"
                    onPress={() => unblockPeer(person.userId)}
                  />
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.about}>
          <Text style={styles.aboutTitle}>HeartWave</Text>
          <Text style={styles.aboutText}>
            Fully offline nearby likes · build 1.0.0{'\n'}
            Bluetooth discovery and sound are best effort and depend on your device and
            system silent mode.{'\n'}
            Inspired by LoveAlarm.{'\n'}
            HeartWave is an independent project and is not affiliated with LoveAlarm or any webtoon, drama, or other app.
          </Text>
        </View>
      </Sheet>

      <ConfirmDialog
        visible={resetOpen}
        icon="trash-outline"
        title="Erase this phone's data?"
        message="Your profile, consent, discovery mode choice, likes, matches, and nearby history will be removed from this device. This cannot be undone."
        confirmLabel="Erase everything"
        cancelLabel="Keep everything"
        tone="danger"
        onConfirm={confirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </Screen>
  );
}

function QuietTimeRow({
  label,
  value,
  onChange,
  stepLabel,
}: {
  label: string;
  value: number;
  onChange: (delta: number) => void;
  stepLabel: string;
}) {
  return (
    <View style={styles.quietRow}>
      <Text style={styles.quietRowLabel}>{label}</Text>
      <View style={styles.quietStepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Make ${stepLabel} earlier by 30 minutes`}
          onPress={() => onChange(-QUIET_STEP_MINUTES)}
          style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}
        >
          <Ionicons name="remove" size={18} color={colors.text} />
        </Pressable>
        <Text style={styles.quietValue}>{formatMinuteOfDay(value)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Make ${stepLabel} later by 30 minutes`}
          onPress={() => onChange(QUIET_STEP_MINUTES)}
          style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={18} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

function RuntimeStat({
  icon,
  value,
  label,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  value: string;
  label: string;
}) {
  return (
    <View style={styles.runtimeStat}>
      <Ionicons name={icon} size={15} color={colors.textMuted} />
      <Text style={styles.runtimeValue}>{value}</Text>
      <Text style={styles.runtimeLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({
  icon,
  title,
  text,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  text: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={17} color={colors.primaryBright} />
      </View>
      <View style={styles.infoCopy}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 3,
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
  statusPanel: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 17,
    overflow: 'hidden',
    gap: 13,
    marginBottom: 26,
  },
  statusTop: {
    flexDirection: 'row',
    gap: 12,
  },
  statusIcon: {
    width: 41,
    height: 41,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCopy: { flex: 1, gap: 4 },
  statusHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  statusTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    flexShrink: 1,
  },
  statusText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  runtimeRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 13,
  },
  runtimeStat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  runtimeValue: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
  },
  runtimeLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  retryButton: {
    alignSelf: 'flex-start',
  },
  foregroundNote: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'flex-start',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  modeBlock: {
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  modeLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  foregroundText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  pocketNote: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    paddingBottom: 12,
    paddingHorizontal: 2,
  },
  group: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    paddingVertical: 4,
    marginBottom: 22,
  },
  pausedGroup: {
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningFaint,
  },
  quietRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    minHeight: 56,
  },
  quietRowLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: typography.body.fontSize,
  },
  quietStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  quietValue: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    minWidth: 76,
    textAlign: 'center',
  },
  quietHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    paddingBottom: 10,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  previewCopy: { flex: 1, gap: 2 },
  previewTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  previewText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  demoOn: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
  },
  demoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  demoCopy: { flex: 1, gap: 2 },
  demoTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  demoText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 11,
    paddingVertical: 13,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCopy: { flex: 1, gap: 3 },
  infoTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  infoText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  resetButton: {
    alignSelf: 'flex-start',
    marginTop: 3,
    marginBottom: 13,
  },
  blockedEmpty: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    paddingVertical: 12,
    paddingHorizontal: 2,
  },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
  },
  blockedCopy: { flex: 1, gap: 3 },
  about: {
    alignItems: 'center',
    marginTop: 5,
    gap: 5,
    paddingHorizontal: 10,
  },
  aboutTitle: {
    color: colors.textMuted,
    fontFamily: fonts.displaySemi,
    fontSize: 16,
  },
  aboutText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  pressed: { opacity: 0.8 },
});
