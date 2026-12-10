import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components';
import { colors, fonts, radius } from '@/ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface ConfirmDialogProps {
  visible: boolean;
  icon?: IconName;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * A small in-app confirmation card. Unlike Alert.alert this also works in the
 * web preview, and it keeps the app's warm paper-and-rose visual language.
 */
export function ConfirmDialog({
  visible,
  icon = 'heart',
  title,
  message,
  confirmLabel,
  cancelLabel = 'Keep it',
  tone = 'default',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Close confirmation"
        />
        <View style={styles.card}>
          <View style={[styles.icon, tone === 'danger' && styles.iconDanger]}>
            <Ionicons
              name={icon}
              size={24}
              color={tone === 'danger' ? colors.danger : colors.roseBright}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.actions}>
            <Button
              label={cancelLabel}
              variant="outline"
              compact
              onPress={onCancel}
              style={styles.action}
            />
            <Button
              label={confirmLabel}
              icon={tone === 'danger' ? 'trash-outline' : 'checkmark'}
              variant={tone === 'danger' ? 'danger' : 'primary'}
              compact
              onPress={onConfirm}
              style={styles.action}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 46, 55, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingTop: 25,
    paddingBottom: 21,
    alignItems: 'center',
    shadowColor: '#123E47',
    shadowOpacity: 0.22,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 18 },
    elevation: 16,
  },
  icon: {
    width: 54,
    height: 54,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 92, 138, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    transform: [{ rotate: '-4deg' }],
  },
  iconDanger: {
    backgroundColor: 'rgba(211, 69, 92, 0.09)',
  },
  title: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.35,
    textAlign: 'center',
  },
  message: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 300,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
    width: '100%',
  },
  action: {
    flex: 1,
    borderRadius: radius.pill,
  },
});
