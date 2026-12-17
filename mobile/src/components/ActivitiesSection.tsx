import type {
  ActivityInput,
  CreateActivityRequest,
  ProjectIndicatorsResponse,
  ProjectResponse,
} from '@evm-dashboard/contracts';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApiClient } from '../api/api-client-context';
import { useDialogAction } from '../hooks/use-dialog-action';
import type { Resource } from '../hooks/use-resource';
import { useScreenLayout } from '../hooks/use-screen-layout';
import { colors, fontSize, spacing } from '../theme/tokens';
import { ActivityCards, type ActivityCardsProps } from './ActivityCards';
import { ActivityFormModal } from './ActivityFormModal';
import { ActivityTable } from './ActivityTable';
import { ACTIVITY_TABLE_TABS, ActivityTableView } from './activity-columns';
import { activityRows } from './activity-rows';
import { Button, ButtonVariant } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { TabBar } from './TabBar';

interface ActivitiesSectionProps {
  project: ProjectResponse;
  indicators: Resource<ProjectIndicatorsResponse>;
  /** Called after each saved change, so the project and its indicators load again (D-010). */
  onChanged: () => void;
}

/** The activities of the project with their indicators, and their create, edit and delete. */
export function ActivitiesSection({
  project,
  indicators,
  onChanged,
}: Readonly<ActivitiesSectionProps>) {
  const client = useApiClient();
  const { table } = useScreenLayout();
  const [tableView, setTableView] = useState(ActivityTableView.INDICATORS);
  const projectId = project.id;

  const form = useDialogAction(
    useCallback(
      async (editing: ActivityInput | null, request: CreateActivityRequest) => {
        if (editing === null) {
          await client.createActivity(projectId, request);
        } else {
          await client.updateActivity(projectId, editing.id, request);
        }
        onChanged();
      },
      [client, projectId, onChanged],
    ),
  );
  const removal = useDialogAction(
    useCallback(
      async ({ id }: ActivityInput) => {
        await client.deleteActivity(projectId, id);
        onChanged();
      },
      [client, projectId, onChanged],
    ),
  );

  const rows = activityRows(project.activities, indicators);
  const showIndicators = indicators.error === null;
  const actions = { onEdit: form.open, onDelete: removal.open };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Actividades
        </Text>
        <Button
          label="+ Agregar"
          accessibilityLabel="Agregar actividad"
          variant={ButtonVariant.PRIMARY}
          onPress={() => form.open(null)}
        />
      </View>
      {rows.length === 0 ? (
        <Text style={styles.empty}>
          Este proyecto aún no tiene actividades. Agrega la primera con “+ Agregar”.
        </Text>
      ) : (
        <ActivityList
          table={table}
          rows={rows}
          showIndicators={showIndicators}
          tableView={tableView}
          onSelectTableView={setTableView}
          {...actions}
        />
      )}
      {form.dialog === null ? null : (
        <ActivityFormModal
          activity={form.dialog.target}
          pending={form.pending}
          error={form.error}
          onSave={form.submit}
          onCancel={form.close}
        />
      )}
      <ConfirmDialog
        visible={removal.dialog !== null}
        title="Eliminar actividad"
        message={`Se eliminará “${removal.dialog?.target.name ?? ''}” y los indicadores del proyecto se recalcularán. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        pendingLabel="Eliminando…"
        pending={removal.pending}
        error={removal.error}
        onConfirm={removal.submit}
        onCancel={removal.close}
      />
    </View>
  );
}

interface ActivityListProps extends ActivityCardsProps {
  table: boolean;
  tableView: ActivityTableView;
  onSelectTableView: (view: ActivityTableView) => void;
}

/**
 * The table with its two views from 900 px, the cards on a phone (D-032). Without
 * indicators, the table shows only the data entered, so the activities stay editable (D-018).
 */
function ActivityList({
  table,
  showIndicators,
  tableView,
  onSelectTableView,
  ...props
}: Readonly<ActivityListProps>) {
  if (!table) {
    return <ActivityCards showIndicators={showIndicators} {...props} />;
  }
  if (!showIndicators) {
    return <ActivityTable view={ActivityTableView.INPUTS} {...props} />;
  }
  return (
    <>
      <TabBar tabs={ACTIVITY_TABLE_TABS} selected={tableView} onSelect={onSelectTableView} />
      <ActivityTable view={tableView} {...props} />
    </>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: fontSize.md },
});
