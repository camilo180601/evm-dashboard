import type { ActivityInput, CreateActivityRequest } from '@evm-dashboard/contracts';
import { useState } from 'react';
import { Platform } from 'react-native';
import type { ApiError } from '../api/api-error';
import { parseNumberInput, toNumberInput } from '../utils/number-input';
import { FormModal } from './FormModal';
import { TextField } from './TextField';

interface ActivityFormModalProps {
  /** The activity to edit, or null to add one. */
  activity: ActivityInput | null;
  pending: boolean;
  error: ApiError | null;
  onSave: (request: CreateActivityRequest) => void;
  onCancel: () => void;
}

type ActivityField = keyof CreateActivityRequest;
type NumberField = Exclude<ActivityField, 'name'>;
type ActivityFormValues = Record<ActivityField, string>;

/** The four numeric inputs of an activity, as the challenge names them. */
const NUMBER_FIELDS: readonly { field: NumberField; label: string; placeholder: string }[] = [
  { field: 'budgetAtCompletion', label: 'Presupuesto (BAC)', placeholder: '10.000' },
  { field: 'plannedPercent', label: '% planificado a la fecha de corte', placeholder: '50' },
  { field: 'actualPercent', label: '% real completado', placeholder: '60' },
  { field: 'actualCost', label: 'Costo real (AC)', placeholder: '4.800' },
];
const FORM_FIELDS: readonly ActivityField[] = ['name', ...NUMBER_FIELDS.map(({ field }) => field)];
/** iOS has no decimal keyboard with both "." and ","; Android's numeric one has them. */
const NUMBER_KEYBOARD = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric';

function initialValues(activity: ActivityInput | null): ActivityFormValues {
  const numberValue = (field: NumberField) =>
    activity === null ? '' : toNumberInput(activity[field]);
  return {
    name: activity?.name ?? '',
    budgetAtCompletion: numberValue('budgetAtCompletion'),
    plannedPercent: numberValue('plannedPercent'),
    actualPercent: numberValue('actualPercent'),
    actualCost: numberValue('actualCost'),
  };
}

function toRequest(values: ActivityFormValues): CreateActivityRequest {
  return {
    name: values.name,
    budgetAtCompletion: parseNumberInput(values.budgetAtCompletion),
    plannedPercent: parseNumberInput(values.plannedPercent),
    actualPercent: parseNumberInput(values.actualPercent),
    actualCost: parseNumberInput(values.actualCost),
  };
}

/** Add or edit an activity (D-027). Mount it only while it is open. */
export function ActivityFormModal({
  activity,
  pending,
  error,
  onSave,
  onCancel,
}: Readonly<ActivityFormModalProps>) {
  const [values, setValues] = useState(() => initialValues(activity));
  const change = (field: ActivityField) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));
  const fieldErrors = error?.fieldErrors ?? {};

  return (
    <FormModal
      title={activity === null ? 'Nueva actividad' : 'Editar actividad'}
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
        placeholder="Diseño"
      />
      {NUMBER_FIELDS.map(({ field, label, placeholder }) => (
        <TextField
          key={field}
          label={label}
          value={values[field]}
          onChangeText={change(field)}
          errors={fieldErrors[field]}
          placeholder={placeholder}
          keyboardType={NUMBER_KEYBOARD}
        />
      ))}
    </FormModal>
  );
}
