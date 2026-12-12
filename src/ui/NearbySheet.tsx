import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { proximityLabel } from '@/core/ids';
import type { PeerView } from '@/core/types';
import { Avatar, Button, IconButton } from '@/ui/components';
import { colors, fonts, radius, shadow } from '@/ui/theme';

interface NearbySheetProps {
  visible: boolean;
  peers: PeerView[];
  incomingCount: number;
  mutualCount: number;
  demoMode: boolean;
  bleError: string | null;
  now: number;
  onClose: () => void;
  onToggleLike: (peer: PeerView) => void;
  onManageLikes: () => void;
  onTestRing: () => void;
  onRetry: () => void;
}

function timeAgo(now: number, timestamp: number): string {
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 15) {
    return 'just now';
  }
  if (seconds < 60) {
    return `${seconds}s ago`;
  }
  return `${Math.floor(seconds / 60)}m ago`;
}

export function NearbySheet({
  visible,
  peers,
  incomingCount,
  mutualCount,
  demoMode,
  bleError,
  now,
  onClose,
  onToggleLike,
  onManageLikes,
  onTestRing,
  onRetry,
}: NearbySheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close nearby hearts"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.kicker}>CLOSE TO YOU</Text>
              <Text style={styles.title}>Nearby hearts</Text>
            </View>
            <IconButton icon="close" label="Close nearby hearts" onPress={onClose} />
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 18) + 18 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.subtitle}>
              These people are sharing a card within Bluetooth range right now. Tap a
              heart to let someone know you like them.
            </Text>

            {demoMode ? (
              <View style={styles.note}>
                <View style={styles.noteIcon}>
                  <Ionicons name="flask" size={16} color={colors.rose} />
                </View>
                <Text style={styles.noteText}>
                  Demo mode is simulating these hearts. Real Bluetooth discovery is paused.
                </Text>
                <Button
                  label="Test ring"
                  compact
                  variant="soft"
                  onPress={() => {
                    onClose();
                    onTestRing();
                  }}
                />
              </View>
            ) : bleError ? (
              <View style={[styles.note, styles.noteWarning]}>
                <View style={[styles.noteIcon, styles.noteIconWarning]}>
                  <Ionicons name="bluetooth" size={16} color={colors.warning} />
                </View>
                <Text style={styles.noteText}>{bleError}</Text>
                <Button label="Retry" compact variant="soft" onPress={onRetry} />
              </View>
            ) : null}

            <View style={styles.summaryRow}>
              <View style={styles.summaryCell}>
                <Text style={styles.summaryValue}>{peers.length}</Text>
                <Text style={styles.summaryLabel}>
                  {peers.length === 1 ? 'person around' : 'people around'}
                </Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryCell}>
                <Text style={[styles.summaryValue, styles.summaryRose]}>{incomingCount}</Text>
                <Text style={styles.summaryLabel}>
                  {incomingCount === 1 ? 'nearby like' : 'nearby likes'}
                </Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryCell}>
                <Text style={[styles.summaryValue, styles.summaryTeal]}>{mutualCount}</Text>
                <Text style={styles.summaryLabel}>
                  {mutualCount === 1 ? 'mutual match' : 'mutual matches'}
                </Text>
              </View>
            </View>

            {peers.length === 0 ? (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="heart-outline" size={30} color={colors.rose} />
                </View>
                <Text style={styles.emptyTitle}>No hearts in range</Text>
                <Text style={styles.emptyText}>
                  Keep LoveAlarm open and Bluetooth on. Names and photos appear here as
                  people come close.
                </Text>
                {demoMode ? (
                  <Button
                    label="Try a test ring"
                    icon="heart"
                    compact
                    variant="soft"
                    onPress={() => {
                      onClose();
                      onTestRing();
                    }}
                  />
                ) : null}
              </View>
            ) : (
              <View style={styles.list}>
                {peers.map((peer) => {
                  const name = peer.displayName;
                  const meta = `${proximityLabel(peer.rssi)} · ${
                    peer.isDemo ? 'Simulated' : timeAgo(now, peer.lastSeenAt)
                  }`;

                  return (
                    <Pressable
                      key={peer.userId}
                      accessibilityRole="button"
                      accessibilityLabel={`${peer.likedByMe ? 'Unlike' : 'Like'} ${name}`}
                      onPress={() => {
                        void Haptics.selectionAsync().catch(() => undefined);
                        onToggleLike(peer);
                      }}
                      style={({ pressed }) => [
                        styles.peerCard,
                        peer.mutual && styles.peerCardMutual,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Avatar
                        name={name}
                        photoBase64={peer.photoBase64}
                        photoMime={peer.photoMime}
                        size={52}
                        ring={peer.mutual}
                      />
                      <View style={styles.peerCopy}>
                        <View style={styles.nameRow}>
                          <Text numberOfLines={1} style={styles.peerName}>
                            {name}
                          </Text>
                          {peer.mutual ? (
                            <View style={styles.matchTag}>
                              <Ionicons name="heart" size={9} color={colors.roseDeep} />
                              <Text style={styles.matchTagLabel}>Match</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.peerMeta}>{meta}</Text>
                        {peer.likedByMe ? (
                          <Text style={styles.likedHint}>
                            {peer.mutual
                              ? 'You both chose each other'
                              : 'You quietly liked this heart'}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        style={[
                          styles.likeButton,
                          peer.likedByMe && styles.likeButtonActive,
                        ]}
                      >
                        <Ionicons
                          name={peer.likedByMe ? 'heart' : 'heart-outline'}
                          size={22}
                          color={peer.likedByMe ? colors.white : colors.rose}
                        />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See who likes you"
              onPress={() => {
                onClose();
                onManageLikes();
              }}
              style={({ pressed }) => [styles.manageLink, pressed && styles.pressed]}
            >
              <View style={styles.manageIcon}>
                <Ionicons name="heart-circle-outline" size={21} color={colors.rose} />
              </View>
              <View style={styles.manageCopy}>
                <Text style={styles.manageTitle}>See who likes you</Text>
                <Text style={styles.manageText}>
                  {incomingCount > 0
                    ? `${incomingCount} ${incomingCount === 1 ? 'heart is' : 'hearts are'} close · identities are not shown until you match`
                    : 'Masked hearts will appear here as people nearby like you'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textDim} />
            </Pressable>

            <View style={styles.privacy}>
              <Ionicons name="lock-closed-outline" size={14} color={colors.textDim} />
              <Text style={styles.privacyText}>
                A one-sided like stays masked on the other phone. Only a mutual match
                reveals both of you in the app.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(5, 32, 38, 0.4)',
  },
  sheet: {
    maxHeight: '86%',
    backgroundColor: colors.background,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 10,
    ...shadow.card,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(18, 46, 55, 0.16)',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    gap: 12,
  },
  headerCopy: { gap: 4, flex: 1 },
  kicker: {
    color: colors.rose,
    fontFamily: fonts.bodySemi,
    fontSize: 9.5,
    letterSpacing: 2.1,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 31,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.16)',
    backgroundColor: 'rgba(255, 92, 138, 0.055)',
    marginBottom: 14,
  },
  noteWarning: {
    borderColor: 'rgba(185, 132, 40, 0.2)',
    backgroundColor: 'rgba(185, 132, 40, 0.06)',
  },
  noteIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 92, 138, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteIconWarning: {
    backgroundColor: 'rgba(185, 132, 40, 0.1)',
  },
  noteText: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 14,
    marginBottom: 14,
    ...shadow.card,
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  summaryValue: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 22,
    textAlign: 'center',
  },
  summaryRose: { color: colors.roseDeep },
  summaryTeal: { color: colors.tealDeep },
  summaryLabel: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 8.6,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginTop: 1,
  },
  summaryDivider: {
    flex: 0,
    width: 1,
    height: 27,
    backgroundColor: colors.border,
  },
  list: { gap: 9 },
  peerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  peerCardMutual: {
    borderColor: 'rgba(255, 92, 138, 0.3)',
    backgroundColor: 'rgba(255, 92, 138, 0.05)',
  },
  peerCopy: { flex: 1, gap: 3 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  peerName: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
    flexShrink: 1,
  },
  peerMeta: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.8,
  },
  likedHint: {
    color: colors.roseDeep,
    fontFamily: fonts.bodyMedium,
    fontSize: 10.2,
  },
  matchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 92, 138, 0.12)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    flexShrink: 0,
  },
  matchTagLabel: {
    color: colors.roseDeep,
    fontFamily: fonts.bodySemi,
    fontSize: 8.4,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  likeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.2)',
    backgroundColor: 'rgba(255, 92, 138, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeButtonActive: {
    backgroundColor: colors.rose,
    borderColor: colors.rose,
    ...shadow.rose,
  },
  empty: {
    alignItems: 'center',
    gap: 9,
    paddingVertical: 26,
    paddingHorizontal: 18,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 92, 138, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    textAlign: 'center',
  },
  emptyText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: 4,
  },
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
    marginTop: 16,
  },
  manageIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 92, 138, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageCopy: { flex: 1, gap: 2 },
  manageTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 13.5,
  },
  manageText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.2,
    lineHeight: 14.5,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 15,
    paddingHorizontal: 2,
  },
  privacyText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.4,
    lineHeight: 15.5,
    flex: 1,
  },
  pressed: { opacity: 0.82 },
});
