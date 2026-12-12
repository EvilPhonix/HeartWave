import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useNow } from '@/hooks/useNow';
import {
  useIncomingLikeViews,
  useOutgoingLikeViews,
} from '@/store/useSelectors';
import {
  Avatar,
  EmptyState,
  Screen,
  SectionLabel,
  Sheet,
} from '@/ui/components';
import { HeartSeal } from '@/ui/HeartSeal';
import { colors, fonts, radius } from '@/ui/theme';

export default function LikesScreen() {
  const router = useRouter();
  const now = useNow(10_000);
  const incoming = useIncomingLikeViews(now);
  const outgoing = useOutgoingLikeViews(now);

  const mutual = incoming.filter((like) => like.mutual);
  const secret = incoming.filter((like) => !like.mutual);
  const previews = incoming.slice(0, 5);

  const openLikes = () => router.push('/manage-likes');

  return (
    <Screen bottomPadding={0}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>HEARTS BEFORE NAMES</Text>
          <Text style={styles.title}>Likes</Text>
        </View>
        <View style={styles.headerSeal}>
          <HeartSeal size={62} />
        </View>
      </View>

      <Text style={styles.subtitle}>
        Someone nearby is thinking of you. You get to decide when you find out who.
      </Text>

      <Sheet>
        <View style={styles.note}>
          <LinearGradient
            colors={['#FFF9FA', '#FFFFFF', '#F2FCFD']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.tape} />
          <View style={styles.noteTop}>
            <Text style={styles.noteKicker}>NEARBY, RIGHT NOW</Text>
            <View style={styles.doodle}>
              <Ionicons name="heart" size={19} color={colors.rose} />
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
                  ? 'Keep LoveAlarm open while you are around people.'
                  : mutual.length > 0
                    ? `${mutual.length} mutual ${mutual.length === 1 ? 'match' : 'matches'} · the rest are still hidden`
                    : 'Like them back when you are ready to reveal each other.'}
              </Text>
            </View>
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
                    size={42}
                    ring
                    style={[styles.previewAvatar, index > 0 && styles.previewOverlap]}
                  />
                ) : (
                  <Avatar
                    key={like.userId}
                    name={like.alias}
                    masked
                    size={42}
                    style={[styles.previewAvatar, index > 0 && styles.previewOverlap]}
                  />
                )
              )
            ) : (
              <Text style={styles.noPreview}>Your first heart will land here.</Text>
            )}
            {incoming.length > previews.length ? (
              <View style={[styles.moreBubble, styles.previewOverlap]}>
                <Text style={styles.moreBubbleLabel}>+{incoming.length - previews.length}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.noteRule} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="See who likes you"
            onPress={openLikes}
            style={({ pressed }) => [styles.openRow, pressed && styles.pressed]}
          >
            <Text style={styles.openLabel}>
              {incoming.length > 0 ? 'See who is close' : 'Open your likes'}
            </Text>
            <View style={styles.openArrow}>
              <Ionicons name="arrow-forward" size={16} color={colors.white} />
            </View>
          </Pressable>

          <Text style={styles.noteFoot}>
            {secret.length > 0
              ? `${secret.length} ${secret.length === 1 ? 'heart is' : 'hearts are'} still a secret. A name only appears when you both choose each other.`
              : 'Nobody is hiding from you right now. Every nearby heart is already a match.'}
          </Text>
        </View>

        {mutual.length > 0 ? (
          <>
            <SectionLabel
              action={<Text style={styles.sectionHint}>{mutual.length} matched</Text>}
            >
              Mutual matches
            </SectionLabel>
            <View style={styles.mutualList}>
              {mutual.map((like) => (
                <View key={like.userId} style={styles.mutualCard}>
                  <Avatar
                    name={like.displayName ?? like.alias}
                    photoBase64={like.photoBase64}
                    photoMime={like.photoMime}
                    size={58}
                    ring
                  />
                  <View style={styles.mutualCopy}>
                    <Text style={styles.mutualName}>{like.displayName ?? like.alias}</Text>
                    <Text style={styles.mutualMeta}>You both said yes · nearby now</Text>
                  </View>
                  <View style={styles.mutualHeart}>
                    <Ionicons name="heart" size={15} color={colors.roseBright} />
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <EmptyState
            icon="sparkles-outline"
            title="No match yet"
            message="When someone you like also likes you, their name and photo appear here for both of you."
          />
        )}

        <SectionLabel
          action={<Text style={styles.sectionHint}>{outgoing.length} total</Text>}
        >
          People you liked
        </SectionLabel>

        {outgoing.length === 0 ? (
          <View style={styles.noOutgoing}>
            <Ionicons name="heart-outline" size={20} color={colors.roseBright} />
            <Text style={styles.noOutgoingText}>
              Tap a heart on the Nearby screen to quietly let someone know.
            </Text>
          </View>
        ) : (
          <View style={styles.outgoingList}>
            {outgoing.map((item, index) => {
              const name = item.peer?.displayName ?? item.like.alias;
              const status = item.mutual ? 'Match' : item.nearby ? 'Nearby' : 'Out of range';
              return (
                <View
                  key={item.like.userId}
                  style={[styles.outgoingRow, index > 0 && styles.outgoingDivider]}
                >
                  <Avatar
                    name={name}
                    photoBase64={item.peer?.profileComplete ? item.peer.photoBase64 : null}
                    photoMime={item.peer?.photoMime}
                    size={38}
                    ring={item.mutual}
                  />
                  <Text numberOfLines={1} style={styles.outgoingName}>
                    {name}
                  </Text>
                  <View style={styles.statusLine}>
                    <View
                      style={[
                        styles.statusDot,
                        item.mutual
                          ? styles.statusDotMatch
                          : item.nearby
                            ? styles.statusDotNearby
                            : styles.statusDotAway,
                      ]}
                    />
                    <Text style={styles.outgoingStatusLabel}>{status}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.privacyNote}>
          <Ionicons name="lock-closed-outline" size={14} color={colors.textDim} />
          <Text style={styles.privacyText}>
            A one-sided like stays masked on the other phone. Only a mutual match
            reveals both of you in the app.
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
  headerSeal: {
    marginBottom: 1,
    transform: [{ rotate: '8deg' }],
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    maxWidth: 326,
  },
  note: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.16)',
    padding: 20,
    overflow: 'hidden',
    marginBottom: 26,
  },
  tape: {
    position: 'absolute',
    top: -6,
    alignSelf: 'center',
    width: 76,
    height: 18,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 190, 205, 0.42)',
    transform: [{ rotate: '-3deg' }],
  },
  noteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noteKicker: {
    color: colors.roseDeep,
    fontFamily: fonts.bodySemi,
    fontSize: 9.5,
    letterSpacing: 1.7,
  },
  doodle: {
    width: 33,
    height: 33,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 92, 138, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-9deg' }],
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 10,
  },
  count: {
    color: colors.roseDeep,
    fontFamily: fonts.display,
    fontSize: 66,
    lineHeight: 72,
    letterSpacing: -2.4,
  },
  countCopy: { gap: 4, flex: 1 },
  countLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
    lineHeight: 19,
  },
  countSub: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 17,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    minHeight: 42,
  },
  previewAvatar: {
    borderColor: colors.surface,
    borderWidth: 2,
  },
  previewOverlap: {
    marginLeft: -12,
  },
  moreBubble: {
    width: 42,
    height: 42,
    borderRadius: 21,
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
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  noteRule: {
    height: 1,
    backgroundColor: 'rgba(255, 92, 138, 0.13)',
    marginTop: 16,
    marginBottom: 3,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  openLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 14.5,
  },
  openArrow: {
    width: 31,
    height: 31,
    borderRadius: 16,
    backgroundColor: colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteFoot: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.6,
    lineHeight: 16,
  },
  sectionHint: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 10.5,
  },
  mutualList: { gap: 9, marginBottom: 9 },
  mutualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 13,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 138, 0.17)',
    backgroundColor: 'rgba(255, 92, 138, 0.045)',
  },
  mutualCopy: { flex: 1, gap: 3 },
  mutualName: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
  },
  mutualMeta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 10.8,
  },
  mutualHeart: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 92, 138, 0.13)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noOutgoing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  noOutgoingText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
  outgoingList: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
  },
  outgoingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
  },
  outgoingDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  outgoingName: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    flex: 1,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotMatch: { backgroundColor: colors.rose },
  statusDotNearby: { backgroundColor: colors.success },
  statusDotAway: { backgroundColor: colors.textDim },
  outgoingStatusLabel: {
    color: colors.textDim,
    fontFamily: fonts.bodySemi,
    fontSize: 9.5,
    letterSpacing: 0.2,
  },
  privacyNote: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    marginTop: 28,
    paddingTop: 16,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderStyle: 'dashed',
  },
  privacyText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10.8,
    lineHeight: 16.5,
    flex: 1,
  },
  pressed: {
    opacity: 0.75,
  },
});
