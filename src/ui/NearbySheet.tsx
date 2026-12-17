import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { proximityLabel } from '@/core/ids';
import type { PeerView } from '@/core/types';
import { Avatar, Button, IconButton } from '@/ui/components';
import { colors, fonts, glow, radius } from '@/ui/theme';

interface NearbySheetProps {
  visible: boolean;
  peers: PeerView[];
  incomingCount: number;
  demoMode: boolean;
  bleError: string | null;
  now: number;
  onClose: () => void;
  onToggleLike: (peer: PeerView) => void;
  onBlockPeer: (peer: PeerView) => void;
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
  demoMode,
  bleError,
  now,
  onClose,
  onToggleLike,
  onBlockPeer,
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
              <Text style={styles.kicker}>Close to you</Text>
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
              These hearts are close within Bluetooth range right now. Tap a heart to
              quietly like someone. In Crush mode names and photos unlock after you both
              like each other.
            </Text>

            {demoMode ? (
              <View style={styles.note}>
                <View style={styles.noteIcon}>
                  <Ionicons name="flask" size={16} color={colors.primary} />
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

            {peers.length === 0 ? (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="heart-outline" size={30} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No hearts in range</Text>
                <Text style={styles.emptyText}>
                  Keep HeartWave open and Bluetooth on. Hearts appear here as people come
                  close; names and photos unlock after you both match.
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
                    <View
                      key={peer.userId}
                      style={[styles.peerCard, peer.mutual && styles.peerCardMutual]}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${peer.likedByMe ? 'Unlike' : 'Like'} ${name}`}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => undefined);
                          onToggleLike(peer);
                        }}
                        style={({ pressed }) => [styles.peerMain, pressed && styles.pressed]}
                      >
                        <Avatar
                          name={name}
                          photoBase64={peer.photoBase64}
                          photoMime={peer.photoMime}
                          size={46}
                          ring={peer.mutual}
                        />
                        <View style={styles.peerCopy}>
                          <View style={styles.nameRow}>
                            <Text numberOfLines={1} style={styles.peerName}>
                              {name}
                            </Text>
                            {peer.mutual ? (
                              <View style={styles.matchTag}>
                                <Ionicons name="heart" size={9} color={colors.primaryBright} />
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
                      </Pressable>
                      <IconButton
                        icon="ban-outline"
                        label={`Block ${name}`}
                        onPress={() => onBlockPeer(peer)}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${peer.likedByMe ? 'Unlike' : 'Like'} ${name}`}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => undefined);
                          onToggleLike(peer);
                        }}
                        style={({ pressed }) => [
                          styles.likeButton,
                          peer.likedByMe && styles.likeButtonActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Ionicons
                          name={peer.likedByMe ? 'heart' : 'heart-outline'}
                          size={22}
                          color={peer.likedByMe ? colors.onAccent : colors.primary}
                        />
                      </Pressable>
                    </View>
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
                <Ionicons name="heart-circle-outline" size={21} color={colors.primary} />
              </View>
              <View style={styles.manageCopy}>
                <Text style={styles.manageTitle}>See who likes you</Text>
                <Text style={styles.manageText}>
                  {incomingCount > 0
                    ? `${incomingCount} ${incomingCount === 1 ? 'heart is' : 'hearts are'} close · identities are not shown until you match`
                    : 'Masked hearts will appear here as people nearby like you'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
            </Pressable>

            <View style={styles.privacy}>
              <Ionicons name="lock-closed-outline" size={14} color={colors.textMuted} />
              <Text style={styles.privacyText}>
                In Crush mode a name or photo never leaves the other phone until you both
                like each other. Block someone to ignore their messages and remove their
                like or match.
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
    backgroundColor: colors.overlay,
  },
  sheet: {
    maxHeight: '86%',
    backgroundColor: colors.surfaceSoft,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 10,
    ...glow.sheet,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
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
    color: colors.primaryBright,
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
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 14,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
    marginBottom: 14,
  },
  noteWarning: {
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningFaint,
  },
  noteIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteIconWarning: {
    backgroundColor: colors.warningSoft,
  },
  noteText: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  list: { gap: 9 },
  peerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  peerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  peerCardMutual: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
  },
  peerCopy: { flex: 1, gap: 2, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 5,
    rowGap: 2,
  },
  peerName: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
    flexShrink: 1,
  },
  peerMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  likedHint: {
    color: colors.primaryBright,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  matchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexShrink: 0,
  },
  matchTagLabel: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  likeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...glow.coral,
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
    backgroundColor: colors.primarySoft,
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
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 4,
  },
  manageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
    marginTop: 16,
  },
  manageIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageCopy: { flex: 1, gap: 2 },
  manageTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  manageText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 15,
    paddingHorizontal: 2,
  },
  privacyText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  pressed: { opacity: 0.82 },
});
