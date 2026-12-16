import type { CreateProjectRequest, ProjectResponse } from '@evm-dashboard/contracts';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApiClient } from '../api/api-client-context';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProjectDashboard } from '../components/ProjectDashboard';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { ProjectList } from '../components/ProjectList';
import { ProjectPicker } from '../components/ProjectPicker';
import { useAction } from '../hooks/use-action';
import { useProject, useProjects } from '../hooks/use-projects';
import { colors, layout, spacing } from '../theme/tokens';
import { resolveSelection, withoutDeleted } from './project-selection';

/** null while closed; inside, the project to edit or null to create one. */
interface ProjectFormState {
  project: ProjectResponse | null;
}

const NO_DELETED_PROJECTS: ReadonlySet<string> = new Set();

/** The only screen: a project list (sidebar or picker, D-026) and the selected project. */
export function DashboardScreen() {
  const client = useApiClient();
  const { width } = useWindowDimensions();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState(NO_DELETED_PROJECTS);
  const [form, setForm] = useState<ProjectFormState | null>(null);
  const [deleting, setDeleting] = useState<ProjectResponse | null>(null);

  const loadedProjects = useProjects();
  const projects = withoutDeleted(loadedProjects, deletedIds);
  const selectedId = resolveSelection(projects, chosenId);
  const project = useProject(selectedId);
  const reloadProjects = loadedProjects.reload;
  const reloadProject = project.reload;

  const save = useAction(
    useCallback(
      async (editing: ProjectResponse | null, request: CreateProjectRequest) => {
        if (editing === null) {
          const created = await client.createProject(request);
          setChosenId(created.id);
        } else {
          await client.updateProject(editing.id, request);
          reloadProject();
        }
        reloadProjects();
      },
      [client, reloadProject, reloadProjects],
    ),
  );

  const remove = useAction(
    useCallback(
      async (projectId: string) => {
        await client.deleteProject(projectId);
        setDeletedIds((current) => new Set(current).add(projectId));
        reloadProjects();
      },
      [client, reloadProjects],
    ),
  );

  const openForm = (editing: ProjectResponse | null) => {
    save.reset();
    setForm({ project: editing });
  };
  const openDelete = (target: ProjectResponse) => {
    remove.reset();
    setDeleting(target);
  };
  const submit = async (request: CreateProjectRequest) => {
    if (form !== null && (await save.run(form.project, request))) {
      setForm(null);
    }
  };
  const confirmDelete = async () => {
    if (deleting !== null && (await remove.run(deleting.id))) {
      setDeleting(null);
    }
  };

  const listProps = {
    projects,
    selectedId,
    onSelect: setChosenId,
    onCreate: () => openForm(null),
  };
  const wide = width >= layout.wideMinWidth;
  const hasProjects = (projects.data?.length ?? 0) > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.layout, wide && styles.wideLayout]}>
        {wide ? (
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
            <ProjectDashboard project={project} onEdit={openForm} onDelete={openDelete} />
          )}
        </ScrollView>
      </View>
      {form === null ? null : (
        <ProjectFormModal
          project={form.project}
          pending={save.pending}
          error={save.error}
          onSave={(request) => void submit(request)}
          onCancel={() => setForm(null)}
        />
      )}
      <ConfirmDialog
        visible={deleting !== null}
        title="Eliminar proyecto"
        message={`Se eliminará “${deleting?.name ?? ''}” con todas sus actividades. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        pending={remove.pending}
        error={remove.error}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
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
