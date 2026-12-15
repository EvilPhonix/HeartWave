import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { prepareAlarmNotifications } from '@/alarm/notifications';
import { restartBle } from '@/ble/bleEngine';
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
} from '@/ui/components';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { colors, fonts, radius } from '@/ui/theme';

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
  const [resetOpen, setResetOpen] = useState(false);
  const [pocketBusy, setPocketBusy] = useState(false);
  const [pocketNote, setPocketNote] = useState<string | null>(null);
  const pocketSupported = Platform.OS === 'android';

  const status = settings.demoMode
    ? { label: 'Demo mode', tone: 'warning' as const }
    : ble.phase === 'active'
      ? { label: 'Discovering', tone: 'active' as const }
      : ble.phase === 'starting'
        ? { label: 'Starting', tone: 'warning' as const }
        : ble.phase === 'idle'
          ? { label: 'Paused', tone: 'neutral' as const }
          : { label: 'Needs attention', tone: 'danger' as const };

  const statusColor =
    status.tone === 'active'
      ? colors.success
      : status.tone === 'warning'
        ? colors.warning
        : status.tone === 'danger'
          ? colors.danger
          : colors.textDim;

  const handleDemo = (enabled: boolean) => {
    setDemoMode(enabled);
    void Haptics.selectionAsync().catch(() => undefined);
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
          <Text style={styles.kicker}>YOUR PHONE, YOUR RULES</Text>
          <Text style={styles.title}>Settings</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Choose how love interrupts you. Everything else stays on this phone.
      </Text>

      <Sheet>
        <View style={styles.statusPanel}>
          <LinearGradient
            colors={['rgba(0, 210, 227, 0.15)', 'rgba(255, 255, 255, 0.2)', 'rgba(255, 92, 138, 0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.statusTop}>
            <View style={styles.statusIcon}>
              <Ionicons
                name={settings.demoMode ? 'flask' : 'bluetooth'}
                size={20}
                color={colors.roseBright}
              />
            </View>
            <View style={styles.statusCopy}>
              <View style={styles.statusHeadingRow}>
                <Text style={styles.statusTitle}>
                  {settings.demoMode
                    ? 'Simulating nearby hearts'
                    : ble.phase === 'active'
                      ? 'Sharing and listening'
                      : 'Nearby discovery is not active'}
                </Text>
                <View style={styles.stateChip}>
                  <View style={[styles.stateDot, { backgroundColor: statusColor }]} />
                  <Text style={styles.stateLabel}>{status.label}</Text>
                </View>
              </View>
              <Text style={styles.statusText}>
                {settings.demoMode
                  ? 'Real Bluetooth scanning and advertising are off until Demo mode is disabled.'
                  : ble.error ??
                    (ble.phase === 'active'
                      ? settings.backgroundAlerts
                        ? 'Pocket mode keeps you discoverable with the screen off or LoveAlarm closed.'
                        : 'Bluetooth is scanning for LoveAlarm services and making you discoverable.'
                      : 'LoveAlarm reads people nearby only while this app is open in the foreground.')}
              </Text>
            </View>
          </View>

          <View style={styles.runtimeRow}>
            <RuntimeStat
              icon="radio-outline"
              value={settings.demoMode ? 'Paused' : ble.scanning ? 'Scanning' : 'Off'}
              label="Scanner"
            />
            <RuntimeStat
              icon="megaphone-outline"
              value={settings.demoMode ? 'Paused' : ble.advertising ? 'Visible' : 'Off'}
              label="Your card"
            />
            <RuntimeStat
              icon="people-outline"
              value={String(settings.demoMode ? peers.length : ble.nearbySeen)}
              label="In range"
            />
          </View>

          {!settings.demoMode && (ble.error || ble.phase !== 'active') ? (
            <Button
              label="Retry Bluetooth setup"
              icon="refresh"
              variant="soft"
              compact
              onPress={() => void restartBle()}
              style={styles.retryButton}
            />
          ) : null}

          <View style={styles.foregroundNote}>
            <Ionicons
              name={settings.backgroundAlerts ? 'notifications' : 'moon-outline'}
              size={14}
              color={settings.backgroundAlerts ? colors.success : colors.warning}
            />
            <Text style={styles.foregroundText}>
              {settings.backgroundAlerts
                ? 'Pocket mode is on. Other phones can still find and ring you with the screen off or LoveAlarm closed.'
                : 'Locking the phone or closing the app stops scanning, advertising, and alarms. Turn on Ring in your pocket to stay discoverable.'}
            </Text>
          </View>
        </View>

        <SectionLabel>Alerts</SectionLabel>
        <View style={styles.group}>
          <SettingRow
            icon="volume-high-outline"
            title="Alarm sound"
            description="Loops the LoveAlarm chime when someone who likes you is close."
            value={settings.sound}
            onChange={(value) => setSetting('sound', value)}
          />
          <Divider />
          <SettingRow
            icon="phone-portrait-outline"
            title="Vibration"
            description="Pulses a short haptic pattern with the alarm. Android vibration follows system settings."
            value={settings.vibration}
            onChange={(value) => setSetting('vibration', value)}
          />
          <Divider />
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
            disabled={!pocketSupported || pocketBusy || settings.demoMode}
          />
          {pocketNote ? <Text style={styles.pocketNote}>{pocketNote}</Text> : null}
          <Divider />
          <View style={styles.previewRow}>
            <View style={styles.previewCopy}>
              <Text style={styles.previewTitle}>Hear it first</Text>
              <Text style={styles.previewText}>
                Plays only on this phone. Nothing is sent to anyone.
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

        <SectionLabel>Privacy & local data</SectionLabel>
        <View style={styles.group}>
          <InfoRow
            icon="cloud-offline-outline"
            title="No servers, no accounts"
            text="Your profile and likes are stored in this app's local storage. Nothing is uploaded."
          />
          <Divider />
          <InfoRow
            icon="lock-closed-outline"
            title="Mutual reveal"
            text="A one-sided like appears here as a masked heart. The app shows names and photos on this Likes screen only after a mutual like."
          />
          <Divider />
          <InfoRow
            icon="bluetooth-outline"
            title="Proximity, not location"
            text="LoveAlarm uses Bluetooth signal strength as a rough distance hint. It does not request GPS or store location history."
          />
          <Divider />
          <InfoRow
            icon="trash-outline"
            title="Start fresh"
            text="Remove your profile, outgoing likes, incoming likes, and nearby peers from this device."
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

        <View style={styles.about}>
          <Text style={styles.aboutTitle}>LoveAlarm</Text>
          <Text style={styles.aboutText}>
            Fully offline nearby likes · build 1.1.0{'\n'}
            Bluetooth discovery and sound are best effort and depend on your device and
            system silent mode.
          </Text>
        </View>
      </Sheet>

      <ConfirmDialog
        visible={resetOpen}
        icon="trash-outline"
        title="Erase this phone?"
        message="Your profile, likes, matches, and nearby history will be removed from this device. This cannot be undone."
        confirmLabel="Erase everything"
        cancelLabel="Keep everything"
        tone="danger"
        onConfirm={confirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </Screen>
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
        <Ionicons name={icon} size={17} color={colors.roseBright} />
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
  statusPanel: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.13)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.12)',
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
  stateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.64)',
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  stateDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  stateLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 8.5,
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  statusText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16.5,
  },
  runtimeRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(18, 46, 55, 0.07)',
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
    fontSize: 11.5,
  },
  runtimeLabel: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 8.4,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  retryButton: {
    alignSelf: 'flex-start',
  },
  foregroundNote: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'flex-start',
    borderTopWidth: 1,
    borderTopColor: 'rgba(18, 46, 55, 0.07)',
    paddingTop: 12,
  },
  foregroundText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.4,
    lineHeight: 16,
    flex: 1,
  },
  pocketNote: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.4,
    lineHeight: 16,
    paddingBottom: 12,
    paddingHorizontal: 2,
  },
  group: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    paddingVertical: 4,
    marginBottom: 8,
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
    fontSize: 13.5,
  },
  previewText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.5,
    lineHeight: 15,
  },
  demoOn: {
    borderColor: 'rgba(255, 135, 166, 0.3)',
    backgroundColor: 'rgba(255, 92, 138, 0.045)',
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
    fontSize: 13,
  },
  demoText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.5,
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
    backgroundColor: 'rgba(255, 92, 138, 0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCopy: { flex: 1, gap: 3 },
  infoTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
  },
  infoText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.6,
    lineHeight: 16,
  },
  resetButton: {
    alignSelf: 'flex-start',
    marginTop: 3,
    marginBottom: 13,
  },
  about: {
    alignItems: 'center',
    marginTop: 27,
    gap: 5,
    paddingHorizontal: 10,
  },
  aboutTitle: {
    color: colors.textMuted,
    fontFamily: fonts.displaySemi,
    fontSize: 16,
  },
  aboutText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 9.8,
    lineHeight: 15,
    textAlign: 'center',
  },
});
