import type { ProjectIndicatorsResponse } from '@evm-dashboard/contracts';
import { StyleSheet, Text, View } from 'react-native';
import type { Resource } from '../hooks/use-resource';
import { colors, fontSize, reloadingOpacity, spacing } from '../theme/tokens';
import { ErrorState } from './ErrorState';
import { IndicatorsUnavailable } from './IndicatorsUnavailable';
import { LoadingState } from './LoadingState';
import { MetricGrid } from './MetricGrid';
import { projectMetrics } from './project-metrics';
import { StatusCard } from './StatusCard';

/** The consolidated indicators of the project: two verdicts on top, the figures below. */
export function IndicatorsPanel({
  indicators,
}: Readonly<{ indicators: Resource<ProjectIndicatorsResponse> }>) {
  if (indicators.error?.isServiceUnavailable) {
    return <IndicatorsUnavailable onRetry={indicators.reload} />;
  }
  if (indicators.error !== null) {
    return (
      <ErrorState
        title="No se pudieron cargar los indicadores"
        error={indicators.error}
        onRetry={indicators.reload}
      />
    );
  }
  if (indicators.data === null) {
    return <LoadingState label="Calculando indicadores…" />;
  }
  const { project, statusDate } = indicators.data;
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Indicadores del proyecto
        </Text>
        <Text style={styles.subtitle}>
          {indicators.loading ? 'Recalculando…' : `Al ${statusDate}`}
        </Text>
      </View>
      <View style={[styles.body, indicators.loading && styles.reloading]}>
        <View style={styles.cards}>
          <StatusCard
            title="Costo"
            abbreviation="CPI"
            formula="EV / AC"
            index={project.costPerformanceIndex}
            testID="project-cpi"
          />
          <StatusCard
            title="Cronograma"
            abbreviation="SPI"
            formula="EV / PV"
            index={project.schedulePerformanceIndex}
            testID="project-spi"
          />
        </View>
        <MetricGrid metrics={projectMetrics(project)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  header: { alignItems: 'baseline', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: fontSize.md },
  body: { gap: spacing.md },
  reloading: { opacity: reloadingOpacity },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
