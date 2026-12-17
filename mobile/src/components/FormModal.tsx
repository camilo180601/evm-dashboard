import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type ApiError, generalMessages } from '../api/api-error';
import { colors, fontSize, layout, radius, spacing } from '../theme/tokens';
import { Button, ButtonVariant } from './Button';

interface FormModalProps {
  title: string;
  /** The body fields the form shows; errors of any other field are shown on top. */
  fields: readonly string[];
  pending: boolean;
  error: ApiError | null;
  onSave: () => void;
  onCancel: () => void;
  children: ReactNode;
}

/** The frame of every form: title, errors that belong to no field, fields and buttons (D-027). */
export function FormModal({
  title,
  fields,
  pending,
  error,
  onSave,
  onCancel,
  children,
}: Readonly<FormModalProps>) {
  const general = error === null ? [] : generalMessages(error, fields);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        {/* "handled": the first tap on a button saves instead of only closing the keyboard. */}
        <ScrollView
          style={styles.dialog}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {general.length === 0 ? null : (
            <Text style={styles.error} accessibilityRole="alert">
              {general.join('\n')}
            </Text>
          )}
          {children}
          <View style={styles.actions}>
            <Button label="Cancelar" onPress={onCancel} disabled={pending} />
            <Button
              label={pending ? 'Guardando…' : 'Guardar'}
              variant={ButtonVariant.PRIMARY}
              onPress={onSave}
              disabled={pending}
            />
          </View>
        </ScrollView>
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
    flexGrow: 0,
    maxWidth: layout.dialogMaxWidth,
    width: '100%',
  },
  content: { gap: spacing.lg, padding: spacing.xl },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  error: {
    backgroundColor: colors.errorBackground,
    borderRadius: radius.sm,
    color: colors.errorText,
    fontSize: fontSize.md,
    padding: spacing.md,
  },
  actions: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' },
});
