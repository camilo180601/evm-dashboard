import type { ProjectSummary } from '@evm-dashboard/contracts';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Resource } from '../hooks/use-resource';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import { Button, ButtonVariant } from './Button';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';

interface ProjectListProps {
  projects: Resource<ProjectSummary[]>;
  selectedId: string | null;
  onSelect: (projectId: string) => void;
  onCreate: () => void;
}

export function describeActivityCount(count: number): string {
  if (count === 0) {
    return 'Sin actividades';
  }
  return count === 1 ? '1 actividad' : `${count} actividades`;
}

export function ProjectList({
  projects,
  selectedId,
  onSelect,
  onCreate,
}: Readonly<ProjectListProps>) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Proyectos</Text>
        <Button
          label="+ Nuevo"
          accessibilityLabel="Crear proyecto"
          variant={ButtonVariant.PRIMARY}
          onPress={onCreate}
        />
      </View>
      <ProjectListBody projects={projects} selectedId={selectedId} onSelect={onSelect} />
    </View>
  );
}

function ProjectListBody({
  projects,
  selectedId,
  onSelect,
}: Readonly<Omit<ProjectListProps, 'onCreate'>>) {
  if (projects.data === null && projects.loading) {
    return <LoadingState label="Cargando proyectos…" />;
  }
  if (projects.error !== null) {
    return (
      <ErrorState
        title="No se pudieron cargar los proyectos"
        error={projects.error}
        onRetry={projects.reload}
      />
    );
  }
  if (projects.data === null || projects.data.length === 0) {
    return <Text style={styles.empty}>Aún no hay proyectos. Crea el primero con “+ Nuevo”.</Text>;
  }
  return (
    <View accessibilityRole="list">
      {projects.data.map((project) => {
        const selected = project.id === selectedId;
        return (
          <Pressable
            key={project.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(project.id)}
            style={[styles.item, selected && styles.selectedItem]}
          >
            <Text style={[styles.name, selected && styles.selectedName]}>{project.name}</Text>
            <Text style={styles.detail}>{describeActivityCount(project.activityCount)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: fontSize.md },
  item: { borderRadius: radius.sm, gap: spacing.xs, padding: spacing.md },
  selectedItem: { backgroundColor: colors.selected },
  name: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  selectedName: { color: colors.primary },
  detail: { color: colors.muted, fontSize: fontSize.sm },
});
