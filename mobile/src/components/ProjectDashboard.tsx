import type { ProjectIndicatorsResponse, ProjectResponse } from '@evm-dashboard/contracts';
import { StyleSheet, View } from 'react-native';
import type { Resource } from '../hooks/use-resource';
import { spacing } from '../theme/tokens';
import { ActivitiesSection } from './ActivitiesSection';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';
import { ProjectHeader } from './ProjectHeader';

interface ProjectDashboardProps {
  project: Resource<ProjectResponse>;
  indicators: Resource<ProjectIndicatorsResponse>;
  onEdit: (project: ProjectResponse) => void;
  onDelete: (project: ProjectResponse) => void;
  onActivitiesChanged: () => void;
}

/** The selected project and its activities. */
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
  return (
    <View style={styles.container}>
      <ProjectHeader
        project={current}
        onEdit={() => onEdit(current)}
        onDelete={() => onDelete(current)}
      />
      <ActivitiesSection
        project={current}
        indicators={indicators}
        onChanged={onActivitiesChanged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xl },
});
