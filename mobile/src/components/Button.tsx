import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

export enum ButtonVariant {
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  DANGER = 'danger',
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

const VARIANT_COLORS: Record<ButtonVariant, { background: string; text: string; border: string }> =
  {
    [ButtonVariant.PRIMARY]: {
      background: colors.primary,
      text: colors.onPrimary,
      border: colors.primary,
    },
    [ButtonVariant.SECONDARY]: {
      background: colors.surface,
      text: colors.text,
      border: colors.border,
    },
    [ButtonVariant.DANGER]: {
      background: colors.danger,
      text: colors.onDanger,
      border: colors.danger,
    },
  };

const DISABLED_OPACITY = 0.5;

export function Button({
  label,
  onPress,
  variant = ButtonVariant.SECONDARY,
  disabled = false,
  accessibilityLabel,
  testID,
}: Readonly<ButtonProps>) {
  const palette = VARIANT_COLORS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={[
        styles.button,
        { backgroundColor: palette.background, borderColor: palette.border },
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  disabled: { opacity: DISABLED_OPACITY },
  label: { fontSize: fontSize.md, fontWeight: '600' },
});
