import type {
  ActivityInput,
  CreateActivityRequest,
  ProjectIndicatorsResponse,
  ProjectResponse,
} from '@evm-dashboard/contracts';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApiClient } from '../api/api-client-context';
import { useDialogAction } from '../hooks/use-dialog-action';
import type { Resource } from '../hooks/use-resource';
import { useWideLayout } from '../hooks/use-wide-layout';
import { colors, fontSize, spacing } from '../theme/tokens';
import { ActivityCards } from './ActivityCards';
import { ActivityFormModal } from './ActivityFormModal';
import { ActivityTable, type ActivityViewProps } from './ActivityTable';
import { activityRows } from './activity-rows';
import { Button, ButtonVariant } from './Button';
import { ConfirmDialog } from './ConfirmDialog';

interface ActivitiesSectionProps {
  project: ProjectResponse;
  indicators: Resource<ProjectIndicatorsResponse>;
  /** Called after each saved change, so the project and its indicators load again (D-010). */
  onChanged: () => void;
}

/** The activities of the project with their CPI and SPI, and their create, edit and delete. */
export function ActivitiesSection({
  project,
  indicators,
  onChanged,
}: Readonly<ActivitiesSectionProps>) {
  const client = useApiClient();
  const wide = useWideLayout();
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

  const viewProps = {
    rows: activityRows(project.activities, indicators),
    showIndicators: indicators.error === null,
    onEdit: form.open,
    onDelete: removal.open,
  };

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
      {viewProps.rows.length === 0 ? (
        <Text style={styles.empty}>
          Este proyecto aún no tiene actividades. Agrega la primera con “+ Agregar”.
        </Text>
      ) : (
        <ActivityList wide={wide} {...viewProps} />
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
        pending={removal.pending}
        error={removal.error}
        onConfirm={removal.submit}
        onCancel={removal.close}
      />
    </View>
  );
}

function ActivityList({ wide, ...viewProps }: Readonly<ActivityViewProps & { wide: boolean }>) {
  return wide ? <ActivityTable {...viewProps} /> : <ActivityCards {...viewProps} />;
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: fontSize.md },
});
