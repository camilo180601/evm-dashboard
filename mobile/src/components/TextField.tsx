import type { ReactNode } from 'react';
import { type KeyboardTypeOptions, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme/tokens';

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  /** Messages the API returned for this field (D-031); the app does not validate on its own. */
  errors?: string[];
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  /** Shown next to the input, such as the "Hoy" button of a date. */
  accessory?: ReactNode;
}

export function TextField({
  label,
  value,
  onChangeText,
  errors = [],
  placeholder,
  multiline = false,
  keyboardType,
  accessory,
}: Readonly<TextFieldProps>) {
  const invalid = errors.length > 0;
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={invalid ? errors.join('. ') : undefined}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          multiline={multiline}
          keyboardType={keyboardType}
          autoCorrect={false}
          style={[styles.input, multiline && styles.multiline, invalid && styles.invalid]}
        />
        {accessory}
      </View>
      {errors.map((message) => (
        <Text key={message} style={styles.error}>
          {message}
        </Text>
      ))}
    </View>
  );
}

const MULTILINE_MIN_HEIGHT = 72;

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontSize: fontSize.md,
    padding: spacing.sm,
  },
  multiline: { minHeight: MULTILINE_MIN_HEIGHT, textAlignVertical: 'top' },
  invalid: { borderColor: colors.errorText },
  error: { color: colors.errorText, fontSize: fontSize.sm },
});
