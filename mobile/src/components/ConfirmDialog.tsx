import { Modal, StyleSheet, Text, View } from 'react-native';
import type { ApiError } from '../api/api-error';
import { colors, fontSize, layout, radius, spacing } from '../theme/tokens';
import { Button, ButtonVariant } from './Button';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** Shown on the confirm button while the action runs, such as "Eliminando…". */
  pendingLabel: string;
  pending: boolean;
  error: ApiError | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A modal instead of Alert.alert, which does nothing on web. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  pendingLabel,
  pending,
  error,
  onConfirm,
  onCancel,
}: Readonly<ConfirmDialogProps>) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.dialog} accessibilityRole="alert">
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          {error === null ? null : <Text style={styles.error}>{error.messages.join('\n')}</Text>}
          <View style={styles.actions}>
            <Button label="Cancelar" onPress={onCancel} disabled={pending} />
            <Button
              label={pending ? pendingLabel : confirmLabel}
              variant={ButtonVariant.DANGER}
              onPress={onConfirm}
              disabled={pending}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    gap: spacing.md,
    maxWidth: layout.dialogMaxWidth,
    padding: spacing.xl,
    width: '100%',
  },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  message: { color: colors.text, fontSize: fontSize.md },
  error: { color: colors.errorText, fontSize: fontSize.md },
  actions: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' },
});
