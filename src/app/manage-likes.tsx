import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { isDemoId } from '@/core/ids';
import { useNow } from '@/hooks/useNow';
import { useAppStore } from '@/store/appStore';
import { useAllIncomingLikeViews } from '@/store/useSelectors';
import type { IncomingLikeView } from '@/core/types';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  IconButton,
  Screen,
  SectionLabel,
  Sheet,
} from '@/ui/components';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { colors, fonts } from '@/ui/theme';

export default function ManageLikesScreen() {
  const router = useRouter();
  const now = useNow(10_000);
  const views = useAllIncomingLikeViews();
  const demoMode = useAppStore((state) => state.settings.demoMode);
  const toggleLike = useAppStore((state) => state.toggleLike);
  const removeLike = useAppStore((state) => state.removeLike);
  const blockPeer = useAppStore((state) => state.blockPeer);
  const markAdmirersSeen = useAppStore((state) => state.markAdmirersSeen);
  const [pendingUnmatch, setPendingUnmatch] = useState<IncomingLikeView | null>(null);

  // Opening the full list also counts as seeing the likes (clears the tab dot).
  useEffect(() => {
    markAdmirersSeen();
  }, [markAdmirersSeen]);

  const mutual = views.filter((like) => like.mutual);
  const secret = views.filter((like) => !like.mutual);

  const isNearby = (like: IncomingLikeView) =>
    demoMode && isDemoId(like.userId) ? true : now - like.lastSeenAt <= 75_000;

  const handleLikeBack = async (like: IncomingLikeView) => {
    toggleLike(like.userId, like.alias);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
  };

  const handleUnmatch = (like: IncomingLikeView) => {
    setPendingUnmatch(like);
  };

  const handleBlock = (like: IncomingLikeView, label: string) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => undefined
    );
    blockPeer(like.userId, label);
  };

  const confirmUnmatch = () => {
    if (!pendingUnmatch) {
      return;
    }
    removeLike(pendingUnmatch.userId);
    setPendingUnmatch(null);
  };

  return (
    <Screen bottomPadding={0}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Quiet likes</Text>
          <Text style={styles.title}>Who likes you</Text>
        </View>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>

      <Sheet>
      <Text style={styles.subtitle}>
        {views.length > 0
          ? `${views.length} ${views.length === 1 ? 'person has' : 'people have'} liked you. ${mutual.length} ${mutual.length === 1 ? 'is a match' : 'are matches'}.`
          : 'No one has liked you nearby yet. Keep your phone close and Bluetooth on.'}
      </Text>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendLock}>
            <Ionicons name="lock-closed" size={11} color={colors.primaryBright} />
          </View>
          <Text style={styles.legendText}>Secret until you both like each other</Text>
        </View>
      </View>

      {mutual.length > 0 ? (
        <>
          <SectionLabel action={<Text style={styles.sectionAction}>Identity revealed</Text>}>
            Mutual matches
          </SectionLabel>
          <View style={styles.list}>
            {mutual.map((like) => {
              const name = like.displayName ?? like.alias;
              return (
                <Card key={like.userId} tone="rose" style={styles.card}>
                  <Avatar
                    name={name}
                    photoBase64={like.photoBase64}
                    photoMime={like.photoMime}
                    size={50}
                    ring
                  />
                  <View style={styles.copy}>
                    <View style={styles.nameRow}>
                      <Text numberOfLines={1} style={styles.name}>
                        {name}
                      </Text>
                      <View style={styles.matchTag}>
                        <Ionicons name="heart" size={9} color={colors.primaryBright} />
                        <Text style={styles.matchTagLabel}>Match</Text>
                      </View>
                    </View>
                    <Text style={styles.meta}>
                      {isNearby(like) ? 'Nearby now' : 'Out of range'}
                      {like.isDemo ? ' · Simulated' : ''}
                    </Text>
                  </View>
                  <IconButton
                    icon="ban-outline"
                    label={`Block ${name}`}
                    size={37}
                    onPress={() => handleBlock(like, name)}
                  />
                  <IconButton
                    icon="heart-dislike-outline"
                    label={`Unmatch ${name}`}
                    tone="danger"
                    size={37}
                    onPress={() => handleUnmatch(like)}
                  />
                </Card>
              );
            })}
          </View>
        </>
      ) : null}

      {secret.length > 0 ? (
        <>
          <SectionLabel
            action={<Text style={styles.sectionAction}>{secret.length} nearby</Text>}
          >
            Secret admirers
          </SectionLabel>
          <View style={styles.list}>
            {secret.map((like) => (
              <View key={like.userId} style={styles.secretCard}>
                <View style={styles.secretTop}>
                  <Avatar name={like.alias} masked size={46} />
                  <View style={styles.copy}>
                    <Text style={styles.secretName}>{like.alias}</Text>
                    <Text style={styles.meta}>
                      {isNearby(like) ? 'Likes you · nearby now' : 'Liked you recently'}
                      {like.isDemo ? ' · Simulated' : ''}
                    </Text>
                  </View>
                  <IconButton
                    icon="ban-outline"
                    label={`Block ${like.alias}`}
                    onPress={() => handleBlock(like, like.alias)}
                  />
                </View>
                <Button
                  label="Like back"
                  icon="heart"
                  compact
                  variant="soft"
                  onPress={() => void handleLikeBack(like)}
                />
              </View>
            ))}
          </View>
          <Text style={styles.secretHint}>
            Liking one of these hearts reveals both of your names and photos. It is the
            only way their identity becomes visible here.
          </Text>
        </>
      ) : null}

      {views.length === 0 ? (
        <EmptyState
          icon="heart-circle-outline"
          title="No likes yet"
          message="When someone nearby likes you, a rose dot appears on your Admirers tab. You can keep them a mystery for as long as you like."
          action={
            <Button
              label="Back to nearby"
              icon="radio-outline"
              compact
              variant="soft"
              onPress={() => router.back()}
            />
          }
        />
      ) : null}

      <View style={styles.footer}>
        <Ionicons name="shield-checkmark-outline" size={15} color={colors.textMuted} />
        <Text style={styles.footerText}>
          This list is stored only on your phone. It is not uploaded anywhere.
        </Text>
      </View>
      </Sheet>

      <ConfirmDialog
        visible={pendingUnmatch !== null}
        icon="heart-dislike-outline"
        title="Remove this match?"
        message={`${pendingUnmatch?.displayName ?? pendingUnmatch?.alias ?? 'This person'} will no longer be a mutual match. They may still like you until they change it.`}
        confirmLabel="Unmatch"
        cancelLabel="Keep match"
        tone="danger"
        onConfirm={confirmUnmatch}
        onCancel={() => setPendingUnmatch(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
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
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 16,
    maxWidth: 340,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  legendLock: {
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendText: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  sectionAction: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  list: { gap: 9, marginBottom: 7 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  copy: { flex: 1, gap: 4, minWidth: 0 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 6,
    rowGap: 2,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
    flexShrink: 1,
  },
  matchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  matchTagLabel: {
    color: colors.primaryBright,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  secretCard: {
    gap: 10,
    padding: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  secretTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  secretName: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
  secretHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 6,
    marginBottom: 6,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 30,
    paddingHorizontal: 6,
  },
  footerText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
