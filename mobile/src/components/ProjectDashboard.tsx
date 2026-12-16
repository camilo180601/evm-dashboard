import type { ProjectResponse } from '@evm-dashboard/contracts';
import { StyleSheet, View } from 'react-native';
import type { Resource } from '../hooks/use-resource';
import { spacing } from '../theme/tokens';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';
import { ProjectHeader } from './ProjectHeader';

interface ProjectDashboardProps {
  project: Resource<ProjectResponse>;
  onEdit: (project: ProjectResponse) => void;
  onDelete: (project: ProjectResponse) => void;
}

/** The selected project. The activities table and the indicators panel are added below it. */
export function ProjectDashboard({ project, onEdit, onDelete }: Readonly<ProjectDashboardProps>) {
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xl },
});
