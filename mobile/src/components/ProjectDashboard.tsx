import type { ProjectIndicatorsResponse, ProjectResponse } from '@evm-dashboard/contracts';
import { StyleSheet, View } from 'react-native';
import type { Resource } from '../hooks/use-resource';
import { reloadingOpacity, spacing } from '../theme/tokens';
import { ActivitiesSection } from './ActivitiesSection';
import { ErrorState } from './ErrorState';
import { EvmBarChart } from './EvmBarChart';
import { IndicatorsPanel } from './IndicatorsPanel';
import { LoadingState } from './LoadingState';
import { ProjectHeader } from './ProjectHeader';

interface ProjectDashboardProps {
  project: Resource<ProjectResponse>;
  indicators: Resource<ProjectIndicatorsResponse>;
  onEdit: (project: ProjectResponse) => void;
  onDelete: (project: ProjectResponse) => void;
  onActivitiesChanged: () => void;
}

/** The selected project: its verdict and figures, its activities and the chart that compares them. */
export function ProjectDashboard({
  project,
  indicators,
  onEdit,
  onDelete,
  onActivitiesChanged,
}: Readonly<ProjectDashboardProps>) {
  if (project.error !== null) {
    return (
      <ErrorState
        title="No se pudo cargar el proyecto"
        error={project.error}
        onRetry={project.reload}
      />
    );
  }
  if (project.data === null) {
    return <LoadingState label="Cargando proyecto…" />;
  }
  const current = project.data;
  const calculated = indicators.data?.activities ?? [];
  return (
    <View style={styles.container}>
      <ProjectHeader
        project={current}
        onEdit={() => onEdit(current)}
        onDelete={() => onDelete(current)}
      />
      <IndicatorsPanel indicators={indicators} />
      <ActivitiesSection
        project={current}
        indicators={indicators}
        onChanged={onActivitiesChanged}
      />
      {calculated.length === 0 ? null : (
        <View style={indicators.loading && styles.reloading}>
          <EvmBarChart activities={calculated} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xl },
  reloading: { opacity: reloadingOpacity },
});
