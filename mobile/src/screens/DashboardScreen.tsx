import type { CreateProjectRequest, ProjectResponse } from '@evm-dashboard/contracts';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApiClient } from '../api/api-client-context';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProjectDashboard } from '../components/ProjectDashboard';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { ProjectList } from '../components/ProjectList';
import { ProjectPicker } from '../components/ProjectPicker';
import { useDialogAction } from '../hooks/use-dialog-action';
import { useIndicators, useProject, useProjects } from '../hooks/use-projects';
import { useScreenLayout } from '../hooks/use-screen-layout';
import { colors, layout, spacing } from '../theme/tokens';
import { resolveSelection, withoutDeleted } from './project-selection';

const NO_DELETED_PROJECTS: ReadonlySet<string> = new Set();

/** The only screen: a project list (sidebar or picker, D-026) and the selected project. */
export function DashboardScreen() {
  const client = useApiClient();
  const { sidebar } = useScreenLayout();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState(NO_DELETED_PROJECTS);

  const loadedProjects = useProjects();
  const projects = withoutDeleted(loadedProjects, deletedIds);
  const selectedId = resolveSelection(projects, chosenId);
  const project = useProject(selectedId);
  const indicators = useIndicators(selectedId);
  const reloadProjects = loadedProjects.reload;
  const reloadProject = project.reload;
  const reloadIndicators = indicators.reload;

  const form = useDialogAction(
    useCallback(
      async (editing: ProjectResponse | null, request: CreateProjectRequest) => {
        if (editing === null) {
          const created = await client.createProject(request);
          setChosenId(created.id);
        } else {
          await client.updateProject(editing.id, request);
          reloadProject();
          reloadIndicators();
        }
        reloadProjects();
      },
      [client, reloadProject, reloadIndicators, reloadProjects],
    ),
  );

  const removal = useDialogAction(
    useCallback(
      async ({ id }: ProjectResponse) => {
        await client.deleteProject(id);
        setDeletedIds((current) => new Set(current).add(id));
        reloadProjects();
      },
      [client, reloadProjects],
    ),
  );

  const reloadAfterActivityChange = useCallback(() => {
    reloadProject();
    reloadIndicators();
    reloadProjects();
  }, [reloadProject, reloadIndicators, reloadProjects]);

  const listProps = {
    projects,
    selectedId,
    onSelect: setChosenId,
    onCreate: () => form.open(null),
  };
  const hasProjects = (projects.data?.length ?? 0) > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.layout, sidebar && styles.wideLayout]}>
        {sidebar ? (
          <ScrollView style={styles.sidebar} contentContainerStyle={styles.sidebarContent}>
            <ProjectList {...listProps} />
          </ScrollView>
        ) : (
          <View style={styles.narrowHeader}>
            {hasProjects ? <ProjectPicker {...listProps} /> : <ProjectList {...listProps} />}
          </View>
        )}
        <ScrollView style={styles.main} contentContainerStyle={styles.mainContent}>
          {selectedId === null ? null : (
            <ProjectDashboard
              project={project}
              indicators={indicators}
              onEdit={form.open}
              onDelete={removal.open}
              onActivitiesChanged={reloadAfterActivityChange}
            />
          )}
        </ScrollView>
      </View>
      {form.dialog === null ? null : (
        <ProjectFormModal
          project={form.dialog.target}
          pending={form.pending}
          error={form.error}
          onSave={form.submit}
          onCancel={form.close}
        />
      )}
      <ConfirmDialog
        visible={removal.dialog !== null}
        title="Eliminar proyecto"
        message={`Se eliminará “${removal.dialog?.target.name ?? ''}” con todas sus actividades. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        pendingLabel="Eliminando…"
        pending={removal.pending}
        error={removal.error}
        onConfirm={removal.submit}
        onCancel={removal.close}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  layout: { flex: 1 },
  wideLayout: { flexDirection: 'row' },
  sidebar: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRightWidth: 1,
    flexGrow: 0,
    width: layout.sidebarWidth,
  },
  sidebarContent: { padding: spacing.lg },
  narrowHeader: { padding: spacing.lg, paddingBottom: 0 },
  main: { flex: 1 },
  mainContent: { gap: spacing.xl, padding: spacing.lg },
});
