import type { CreateProjectRequest, ProjectResponse } from '@evm-dashboard/contracts';
import { useState } from 'react';
import type { ApiError } from '../api/api-error';
import { todayIsoDate } from '../utils/dates';
import { Button } from './Button';
import { FormModal } from './FormModal';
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

  return (
    <FormModal
      title={project === null ? 'Nuevo proyecto' : 'Editar proyecto'}
      fields={FORM_FIELDS}
      pending={pending}
      error={error}
      onSave={() => onSave(toRequest(values))}
      onCancel={onCancel}
    >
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
    </FormModal>
  );
}
