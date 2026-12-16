import type { CreateProjectRequest, ProjectResponse } from '@evm-dashboard/contracts';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type ApiError, generalMessages } from '../api/api-error';
import { colors, fontSize, layout, radius, spacing } from '../theme/tokens';
import { todayIsoDate } from '../utils/dates';
import { Button, ButtonVariant } from './Button';
import { TextField } from './TextField';

interface ProjectFormModalProps {
  /** The project to edit, or null to create one. */
  project: ProjectResponse | null;
  pending: boolean;
  error: ApiError | null;
  onSave: (request: CreateProjectRequest) => void;
  onCancel: () => void;
}

type ProjectFormValues = Record<keyof CreateProjectRequest, string>;

const FORM_FIELDS: readonly (keyof CreateProjectRequest)[] = ['name', 'description', 'statusDate'];
const NO_DESCRIPTION = '';

function initialValues(project: ProjectResponse | null): ProjectFormValues {
  return {
    name: project?.name ?? '',
    description: project?.description ?? NO_DESCRIPTION,
    statusDate: project?.statusDate ?? todayIsoDate(),
  };
}

/** An empty description means "no description", which the API spells null. */
function toRequest(values: ProjectFormValues): CreateProjectRequest {
  return {
    name: values.name,
    description: values.description === NO_DESCRIPTION ? null : values.description,
    statusDate: values.statusDate,
  };
}

/** Create or edit a project. Mount it only while it is open, so each opening starts afresh. */
export function ProjectFormModal({
  project,
  pending,
  error,
  onSave,
  onCancel,
}: Readonly<ProjectFormModalProps>) {
  const [values, setValues] = useState(() => initialValues(project));
  const change = (field: keyof ProjectFormValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));
  const fieldErrors = error?.fieldErrors ?? {};
  const general = error === null ? [] : generalMessages(error, FORM_FIELDS);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <ScrollView style={styles.dialog} contentContainerStyle={styles.content}>
          <Text style={styles.title} accessibilityRole="header">
            {project === null ? 'Nuevo proyecto' : 'Editar proyecto'}
          </Text>
          {general.length === 0 ? null : (
            <Text style={styles.error} accessibilityRole="alert">
              {general.join('\n')}
            </Text>
          )}
          <TextField
            label="Nombre"
            value={values.name}
            onChangeText={change('name')}
            errors={fieldErrors.name}
            placeholder="Portal de clientes"
          />
          <TextField
            label="Descripción (opcional)"
            value={values.description}
            onChangeText={change('description')}
            errors={fieldErrors.description}
            multiline
          />
          <TextField
            label="Fecha de corte (AAAA-MM-DD)"
            value={values.statusDate}
            onChangeText={change('statusDate')}
            errors={fieldErrors.statusDate}
            placeholder="2026-12-15"
            keyboardType="numbers-and-punctuation"
            accessory={
              <Button
                label="Hoy"
                accessibilityLabel="Usar la fecha de hoy"
                onPress={() => change('statusDate')(todayIsoDate())}
              />
            }
          />
          <View style={styles.actions}>
            <Button label="Cancelar" onPress={onCancel} disabled={pending} />
            <Button
              label={pending ? 'Guardando…' : 'Guardar'}
              variant={ButtonVariant.PRIMARY}
              onPress={() => onSave(toRequest(values))}
              disabled={pending}
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexGrow: 0,
    maxWidth: layout.dialogMaxWidth,
    width: '100%',
  },
  content: { gap: spacing.lg, padding: spacing.xl },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  error: {
    backgroundColor: colors.errorBackground,
    borderRadius: radius.sm,
    color: colors.errorText,
    fontSize: fontSize.md,
    padding: spacing.md,
  },
  actions: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' },
});
