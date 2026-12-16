import { StyleSheet, Text, View } from 'react-native';
import type { ApiError } from '../api/api-error';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import { Button } from './Button';

interface ErrorStateProps {
  title: string;
  error: ApiError;
  onRetry: () => void;
}

export function ErrorState({ title, error, onRetry }: Readonly<ErrorStateProps>) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{error.messages.join('\n')}</Text>
      <Button label="Reintentar" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    backgroundColor: colors.errorBackground,
    borderRadius: radius.md,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  title: { color: colors.errorText, fontSize: fontSize.lg, fontWeight: '700' },
  message: { color: colors.errorText, fontSize: fontSize.md },
});
