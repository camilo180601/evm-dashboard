import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import { Button } from './Button';

/** evm-service answered 503 or not at all: the project and its activities still work (D-001). */
export function IndicatorsUnavailable({ onRetry }: Readonly<{ onRetry: () => void }>) {
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="alert">
        ⚠ Indicadores no disponibles
      </Text>
      <Text style={styles.message}>
        El servicio de cálculo no responde en este momento. Puedes seguir editando el proyecto y sus
        actividades; los indicadores aparecerán cuando el servicio vuelva.
      </Text>
      <Button label="Reintentar" accessibilityLabel="Reintentar indicadores" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
    backgroundColor: colors.warningBackground,
    borderColor: colors.warningBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  title: { color: colors.warningText, fontSize: fontSize.lg, fontWeight: '700' },
  message: { color: colors.warningText, fontSize: fontSize.md },
});
