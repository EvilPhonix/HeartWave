import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { heartWaveCodeFor, parseHeartWaveCode } from '@/core/heartwaveCode';
import { useCopyHeartWaveCode } from '@/hooks/useCopyHeartWaveCode';
import { useAppStore, type AddCrushResult } from '@/store/appStore';
import {
  Button,
  Card,
  IconButton,
  Screen,
  SectionLabel,
  Sheet,
} from '@/ui/components';
import { HeartWaveQr } from '@/ui/HeartWaveQr';
import { colors, fonts, radius } from '@/ui/theme';

const RESULT_COPY: Record<
  AddCrushResult,
  { title: string; message: string; tone: 'success' | 'danger' }
> = {
  added: {
    title: 'Crush added',
    message:
      'They are now on your liked list. When you pass near each other, HeartWave will share your heart quietly.',
    tone: 'success',
  },
  exists: {
    title: 'Already in your likes',
    message: 'This person is already on your liked list. No need to add them twice.',
    tone: 'danger',
  },
  self: {
    title: "That's your own code",
    message: 'Share your code with someone else, then enter the code they send you.',
    tone: 'danger',
  },
  invalid: {
    title: 'Check that code',
    message: 'HeartWave codes look like HW-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XX.',
    tone: 'danger',
  },
};

export default function AddCrushScreen() {
  const router = useRouter();
  const profile = useAppStore((state) => state.profile);
  const addCrushByCode = useAppStore((state) => state.addCrushByCode);

  const [input, setInput] = useState('');
  const [result, setResult] = useState<AddCrushResult | null>(null);
  const [showQr, setShowQr] = useState(false);

  const ownCode = useMemo(
    () => (profile ? heartWaveCodeFor(profile.userId) : null),
    [profile]
  );
  const { copied, copy } = useCopyHeartWaveCode(ownCode);
  const parsed = input.trim() ? parseHeartWaveCode(input) : null;
  const showInputError = input.trim().length > 0 && !parsed;

  const handleAdd = () => {
    if (!parsed) {
      setResult('invalid');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => undefined
      );
      return;
    }
    const outcome = addCrushByCode(parsed);
    setResult(outcome);
    void Haptics.notificationAsync(
      outcome === 'added'
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning
    ).catch(() => undefined);
    if (outcome === 'added') {
      setInput('');
    }
  };

  const resultCopy = result ? RESULT_COPY[result] : null;

  return (
    <Screen bottomPadding={28}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>Add a crush</Text>
          <Text style={styles.title}>Share a heart</Text>
        </View>
        <IconButton icon="close" label="Close add crush" onPress={() => router.back()} />
      </View>

      <View style={styles.intro}>
        <View style={styles.introIcon}>
          <Ionicons name="heart" size={16} color={colors.primaryBright} />
        </View>
        <Text style={styles.introText}>
          Like someone who is not nearby yet? Share your HeartWave code so they can add
          you before you meet.
        </Text>
      </View>

      <Sheet>
        <SectionLabel>Your HeartWave code</SectionLabel>
        <View style={styles.codeCard}>
          <View style={styles.codeIcon}>
            <Ionicons name="heart" size={18} color={colors.primaryBright} />
          </View>

          <Text style={styles.ownCode} selectable>
            {ownCode ?? 'Create a profile first'}
          </Text>
          <Text style={styles.codeHint}>
            This code only carries your random HeartWave ID. No name, photo, or account
            is inside.
          </Text>

          <View style={styles.codeActions}>
            <Button
              label={copied ? 'Code copied' : 'Copy my code'}
              icon={copied ? 'checkmark' : 'copy-outline'}
              variant="soft"
              compact
              disabled={!ownCode}
              onPress={() => void copy()}
              style={styles.codeAction}
            />
            <Button
              label={showQr ? 'Hide QR' : 'Show QR'}
              icon={showQr ? 'eye-off-outline' : 'qr-code-outline'}
              variant="soft"
              compact
              disabled={!ownCode}
              onPress={() => setShowQr((visible) => !visible)}
              style={styles.codeAction}
            />
          </View>

          {showQr && ownCode ? (
            <View style={styles.qrBlock}>
              <HeartWaveQr value={ownCode} size={212} />
              <Text style={styles.qrHint}>
                Let them scan this with their phone camera, or show it so they can add
                your code under Enter their code.
              </Text>
            </View>
          ) : null}
        </View>

        <SectionLabel>Enter their code</SectionLabel>
        <Card style={styles.enterCard}>
          <Text style={styles.inputLabel}>HeartWave code</Text>
          <TextInput
            value={input}
            onChangeText={(next) => {
              setInput(next);
              if (result) {
                setResult(null);
              }
            }}
            placeholder="HW-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XX"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            selectionColor={colors.primary}
            style={[
              styles.input,
              showInputError && styles.inputInvalid,
            ]}
            accessibilityLabel="HeartWave code"
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
          <Text style={styles.inputHint}>
            Type the HeartWave code they send you. Dashes and spaces are optional.
          </Text>

          {resultCopy ? (
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.resultBanner,
                resultCopy.tone === 'success'
                  ? styles.resultSuccess
                  : styles.resultDanger,
              ]}
            >
              <Ionicons
                name={
                  resultCopy.tone === 'success'
                    ? 'heart-circle'
                    : 'alert-circle-outline'
                }
                size={18}
                color={
                  resultCopy.tone === 'success' ? colors.success : colors.danger
                }
              />
              <View style={styles.resultCopy}>
                <Text
                  style={[
                    styles.resultTitle,
                    resultCopy.tone === 'success'
                      ? styles.resultTitleSuccess
                      : styles.resultTitleDanger,
                  ]}
                >
                  {resultCopy.title}
                </Text>
                <Text style={styles.resultMessage}>{resultCopy.message}</Text>
              </View>
            </View>
          ) : null}

          <Button
            label="Add to my crushes"
            icon="heart"
            disabled={input.trim().length === 0}
            onPress={handleAdd}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to nearby"
            onPress={() => router.navigate('/nearby')}
            style={({ pressed }) => [styles.backLink, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={15} color={colors.textMuted} />
            <Text style={styles.backLabel}>Back to nearby</Text>
          </Pressable>
        </Card>

        <View style={styles.privacyNote}>
          <Ionicons name="shield-checkmark-outline" size={15} color={colors.textMuted} />
          <Text style={styles.privacyText}>
            Adding a code stores one outgoing like on this phone. Nothing is sent until
            you are close to each other with HeartWave running.
          </Text>
        </View>
      </Sheet>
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
  headerCopy: { flex: 1 },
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
  intro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
  },
  introIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  introText: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
  codeCard: {
    alignItems: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    paddingVertical: 20,
    gap: 10,
    marginBottom: 24,
  },
  codeIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  ownCode: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
    letterSpacing: 1.1,
    textAlign: 'center',
  },
  codeHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 290,
  },
  codeActions: {
    alignSelf: 'stretch',
    gap: 8,
  },
  codeAction: {
    alignSelf: 'stretch',
  },
  qrBlock: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  qrHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 280,
  },
  enterCard: {
    gap: 10,
    marginBottom: 18,
  },
  inputLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
  input: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    letterSpacing: 0.8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: 13,
    minHeight: 50,
  },
  inputInvalid: {
    borderColor: colors.warningBorder,
  },
  inputHint: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: 12,
  },
  resultSuccess: {
    borderColor: colors.successBorder,
    backgroundColor: colors.successSoft,
  },
  resultDanger: {
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerSoft,
  },
  resultCopy: { flex: 1, gap: 2 },
  resultTitle: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  resultTitleSuccess: { color: colors.success },
  resultTitleDanger: { color: colors.danger },
  resultMessage: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
  },
  backLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
  },
  privacyText: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  pressed: { opacity: 0.75 },
});
