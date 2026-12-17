import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useNow } from '@/hooks/useNow';
import { useAppStore } from '@/store/appStore';
import {
  useAllIncomingLikeViews,
  useNearbyPeerViews,
  useOutgoingLikeViews,
} from '@/store/useSelectors';
import {
  Avatar,
  Button,
  EmptyState,
  IconButton,
  Screen,
  SectionLabel,
  Sheet,
} from '@/ui/components';
import { colors, fonts, glow, gradients, radius } from '@/ui/theme';

const LIVE_WINDOW_MS = 75_000;

export default function AdmirersScreen() {
  const router = useRouter();
  const now = useNow(10_000);
  const incoming = useAllIncomingLikeViews();
  const outgoing = useOutgoingLikeViews(now);
  const peers = useNearbyPeerViews(now);
  const demoMode = useAppStore((state) => state.settings.demoMode);
  const toggleLike = useAppStore((state) => state.toggleLike);
  const blockPeer = useAppStore((state) => state.blockPeer);
  const markAdmirersSeen = useAppStore((state) => state.markAdmirersSeen);
  const isFocused = useIsFocused();
  const newestIncomingAt = incoming.reduce(
    (latest, like) => Math.max(latest, like.firstSeenAt ?? 0),
    0
  );

  useFocusEffect(
    useCallback(() => {
      markAdmirersSeen();
    }, [markAdmirersSeen])
  );

  // A like that lands while this tab is already open counts as seen too.
  useEffect(() => {
    if (isFocused) {
      markAdmirersSeen();
    }
  }, [isFocused, newestIncomingAt, markAdmirersSeen]);

  const isLive = (like: { lastSeenAt: number; isDemo: boolean }) =>
    (demoMode && like.isDemo) || now - like.lastSeenAt <= LIVE_WINDOW_MS;

  const mutual = incoming.filter((like) => like.mutual);
  const secret = incoming.filter((like) => !like.mutual);
  const liveCount = incoming.filter(isLive).length;
  const previews = incoming.slice(0, 5);

  const openLikes = () => router.push('/manage-likes');

  const handleLikeBack = (userId: string, alias: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
    toggleLike(userId, alias);
  };

  const handleBlock = (userId: string, alias: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => undefined
    );
    blockPeer(userId, alias);
  };

  return (
    <Screen bottomPadding={0}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>Hearts before names</Text>
          <Text style={styles.title}>Admirers</Text>
        </View>
        <View style={styles.headerCount}>
          <Ionicons name="heart" size={14} color={colors.primaryBright} />
          <Text style={styles.headerCountLabel}>{incoming.length}</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        Someone nearby is thinking of you. You decide when to find out who.
      </Text>

      <Sheet>
        <View style={styles.hero}>
          <LinearGradient
            colors={gradients.card}
            start={{ x: 0.05, y: 0 }}
            end={{ x: 0.95, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.heroHeart} accessibilityElementsHidden>
            <Ionicons name="heart" size={132} color={colors.primary} />
          </View>

          <View style={styles.heroTop}>
            <Text style={styles.heroKicker}>Hearts for you</Text>
            <View style={styles.liveChip}>
              <View style={[styles.liveDot, liveCount === 0 && styles.liveDotIdle]} />
              <Text style={styles.liveLabel}>
                {liveCount > 0 ? `${liveCount} live` : 'Quiet for now'}
              </Text>
            </View>
          </View>

          <View style={styles.countRow}>
            <Text style={styles.count}>{incoming.length}</Text>
            <View style={styles.countCopy}>
              <Text style={styles.countLabel}>
                {incoming.length === 0
                  ? 'No secret hearts yet'
                  : incoming.length === 1
                    ? 'person is keeping a secret'
                    : 'people are keeping a secret'}
              </Text>
              <Text style={styles.countSub}>
                {incoming.length === 0
                  ? 'Keep HeartWave open while you are around people.'
                  : mutual.length > 0
                    ? `${mutual.length} mutual ${mutual.length === 1 ? 'match' : 'matches'} · the rest stay hidden`
                    : 'Like a heart back when you are ready to reveal each other.'}
              </Text>
            </View>
          </View>

          <View style={styles.nearbyRow}>
            <Ionicons name="radio-outline" size={13} color={colors.textMuted} />
            <Text style={styles.nearbyText}>
              {peers.length === 0
                ? 'No HeartWave phones in range right now'
                : `${peers.length} ${peers.length === 1 ? 'person' : 'people'} nearby right now`}
            </Text>
          </View>

          <View style={styles.previewRow}>
            {previews.length > 0 ? (
              previews.map((like, index) =>
                like.mutual ? (
                  <Avatar
                    key={like.userId}
                    name={like.displayName ?? like.alias}
                    photoBase64={like.photoBase64}
                    photoMime={like.photoMime}
                    size={44}
                    ring
                    style={[styles.previewAvatar, index > 0 && styles.previewOverlap]}
                  />
                ) : (
                  <Avatar
                    key={like.userId}
                    name={like.alias}
                    masked
                    size={44}
                    style={[styles.previewAvatar, index > 0 && styles.previewOverlap]}
                  />
                )
              )
            ) : (
              <View style={styles.noPreview}>
                <Ionicons name="heart-outline" size={16} color={colors.textMuted} />
                <Text style={styles.noPreviewText}>Your first heart lands here.</Text>
              </View>
            )}
            {incoming.length > previews.length ? (
              <View style={[styles.moreBubble, styles.previewOverlap]}>
                <Text style={styles.moreBubbleLabel}>
                  +{incoming.length - previews.length}
                </Text>
              </View>
            ) : null}
          </View>

          <Button
            label={incoming.length > 0 ? 'See who likes you' : 'Open your likes'}
            icon="heart"
            onPress={openLikes}
            style={styles.heroButton}
          />
        </View>

        {secret.length > 0 ? (
          <>
            <SectionLabel
              action={<Text style={styles.sectionHint}>{secret.length} hidden</Text>}
            >
              Secret admirers
            </SectionLabel>
            <View style={styles.list}>
              {secret.map((like) => {
                const live = isLive(like);
                return (
                  <View key={like.userId} style={styles.secretCard}>
                    <View style={styles.secretTop}>
                      <Avatar name={like.alias} masked size={46} />
                      <View style={styles.cardCopy}>
                        <Text style={styles.secretAlias}>{like.alias}</Text>
                        <Text style={styles.cardMeta}>
                          {live ? 'Likes you · nearby now' : 'Liked you earlier'}
                          {like.isDemo ? ' · Simulated' : ''}
                        </Text>
                      </View>
                      <IconButton
                        icon="ban-outline"
                        label={`Block ${like.alias}`}
                        onPress={() => handleBlock(like.userId, like.alias)}
                      />
                    </View>
                    <Button
                      label="Like back"
                      icon="heart"
                      compact
                      variant="soft"
                      onPress={() => handleLikeBack(like.userId, like.alias)}
                    />
                  </View>
                );
              })}
            </View>
            <Text style={styles.sectionNote}>
              A name only appears after you both choose each other.
            </Text>
          </>
        ) : null}

        {mutual.length > 0 ? (
          <>
            <SectionLabel
              action={<Text style={styles.sectionHint}>{mutual.length} matched</Text>}
            >
              Mutual matches
            </SectionLabel>
            <View style={styles.list}>
              {mutual.map((like) => {
                const name = like.displayName ?? like.alias;
                return (
                  <Pressable
                    key={like.userId}
                    accessibilityRole="button"
                    accessibilityLabel={`Open match ${name}`}
                    onPress={openLikes}
                    style={({ pressed }) => [
                      styles.mutualCard,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Avatar
                      name={name}
                      photoBase64={like.photoBase64}
                      photoMime={like.photoMime}
                      size={56}
                      ring
                      style={glow.coral}
                    />
                    <View style={styles.cardCopy}>
                      <View style={styles.nameRow}>
                        <Text numberOfLines={1} style={styles.mutualName}>
                          {name}
                        </Text>
                        <View style={styles.matchTag}>
                          <Ionicons name="heart" size={9} color={colors.primaryBright} />
                          <Text style={styles.matchTagLabel}>Match</Text>
                        </View>
                      </View>
                      <Text style={styles.cardMeta}>
                        You both said yes · {isLive(like) ? 'nearby now' : 'seen earlier'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : incoming.length === 0 ? (
          <EmptyState
            icon="sparkles-outline"
            title="No match yet"
            message="When someone you like also likes you, their name and photo appear here for both of you."
          />
        ) : null}

        <SectionLabel
          action={<Text style={styles.sectionHint}>{outgoing.length} total</Text>}
        >
          People you liked
        </SectionLabel>

        {outgoing.length === 0 ? (
          <View style={styles.noOutgoing}>
            <View style={styles.noOutgoingIcon}>
              <Ionicons name="heart-outline" size={18} color={colors.primaryBright} />
            </View>
            <Text style={styles.noOutgoingText}>
              Tap a heart on Nearby, or add someone by code from Profile, to quietly let
              them know.
            </Text>
          </View>
        ) : (
          <View style={styles.outgoingList}>
            {outgoing.map((item, index) => {
              const name = item.peer?.displayName ?? item.like.alias;
              const isMatch = item.mutual;
              const status = isMatch ? 'Match' : item.nearby ? 'Nearby' : 'Out of range';
              return (
                <View
                  key={item.like.userId}
                  style={[styles.outgoingRow, index > 0 && styles.outgoingDivider]}
                >
                  <Avatar
                    name={name}
                    photoBase64={item.peer?.profileComplete ? item.peer.photoBase64 : null}
                    photoMime={item.peer?.photoMime}
                    size={40}
                    ring={isMatch}
                  />
                  <View style={styles.outgoingCopy}>
                    <Text numberOfLines={1} style={styles.outgoingName}>
                      {name}
                    </Text>
                    <View style={styles.statusLine}>
                      <View
                        style={[
                          styles.statusDot,
                          isMatch
                            ? styles.statusDotMatch
                            : item.nearby
                              ? styles.statusDotNearby
                              : styles.statusDotAway,
                        ]}
                      />
                      <Text style={styles.outgoingStatusLabel}>{status}</Text>
                      {item.like.source === 'code' ? (
                        <Text style={styles.sourceLabel}>· Added by code</Text>
                      ) : null}
                    </View>
                  </View>
                  {isMatch ? (
                    <Ionicons name="heart" size={16} color={colors.primaryBright} />
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.privacyNote}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.textMuted} />
          <Text style={styles.privacyText}>
            A one-sided like stays masked on the other phone. Only a mutual match reveals
            both of you in the app. Everything here stays on this device.
          </Text>
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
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
  headerCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
    marginBottom: 2,
  },
  headerCountLabel: {
    color: colors.primaryBright,
    fontFamily: fonts.displaySemi,
    fontSize: 14,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
    maxWidth: 360,
  },
  hero: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 18,
    overflow: 'hidden',
    marginBottom: 24,
    backgroundColor: colors.surface,
    ...glow.card,
  },
  heroHeart: {
    position: 'absolute',
    top: -34,
    right: -34,
    opacity: 0.07,
    transform: [{ rotate: '16deg' }],
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroKicker: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
  },
  liveDotIdle: {
    backgroundColor: colors.textMuted,
  },
  liveLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 10,
  },
  count: {
    color: colors.primaryBright,
    fontFamily: fonts.display,
    fontSize: 64,
    lineHeight: 70,
    letterSpacing: -2.2,
  },
  countCopy: { gap: 4, flex: 1 },
  countLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
    lineHeight: 20,
  },
  countSub: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  nearbyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  nearbyText: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    minHeight: 44,
  },
  previewAvatar: {
    borderColor: colors.surface,
    borderWidth: 2,
  },
  previewOverlap: {
    marginLeft: -12,
  },
  moreBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreBubbleLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
  },
  noPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noPreviewText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  heroButton: {
    marginTop: 16,
  },
  sectionHint: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  sectionNote: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: -4,
    marginBottom: 22,
    paddingHorizontal: 4,
  },
  list: { gap: 9, marginBottom: 22 },
  cardCopy: { flex: 1, gap: 3, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  secretCard: {
    gap: 10,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secretTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  secretAlias: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
  cardMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  mutualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryFaint,
  },
  mutualName: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
    flexShrink: 1,
  },
  matchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  matchTagLabel: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  noOutgoing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 18,
  },
  noOutgoingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  noOutgoingText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  outgoingList: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
  },
  outgoingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
  },
  outgoingDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  outgoingCopy: { flex: 1, gap: 2, minWidth: 0 },
  outgoingName: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotMatch: { backgroundColor: colors.primary },
  statusDotNearby: { backgroundColor: colors.success },
  statusDotAway: { backgroundColor: colors.textMuted },
  outgoingStatusLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  sourceLabel: {
    color: colors.glowGold,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
  },
  privacyNote: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    marginTop: 24,
    paddingTop: 16,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderStyle: 'dashed',
  },
  privacyText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
