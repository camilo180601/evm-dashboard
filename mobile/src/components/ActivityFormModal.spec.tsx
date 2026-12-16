import { render, screen, userEvent } from '@testing-library/react-native';
import { ApiError } from '../api/api-error';
import { DESIGN } from '../test-support/fixtures';
import { ActivityFormModal } from './ActivityFormModal';

const ACTUAL_COST_NEGATIVE = 'El costo real (AC) no puede ser menor que 0';
const UNKNOWN_FIELD = 'El campo color no está permitido';

async function renderForm(overrides: Partial<Parameters<typeof ActivityFormModal>[0]> = {}) {
  const props = {
    activity: null,
    pending: false,
    error: null,
    onSave: jest.fn(),
    onCancel: jest.fn(),
    ...overrides,
  };
  await render(<ActivityFormModal {...props} />);
  return props;
}

describe('ActivityFormModal', () => {
  it('adds an activity reading the numbers in es-CO', async () => {
    const user = userEvent.setup();
    const { onSave } = await renderForm();

    expect(screen.getByRole('header', { name: 'Nueva actividad' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Nombre'), 'Diseño');
    await user.type(screen.getByLabelText('Presupuesto (BAC)'), '10.000');
    await user.type(screen.getByLabelText('% planificado a la fecha de corte'), '50');
    await user.type(screen.getByLabelText('% real completado'), '62,5');
    await user.type(screen.getByLabelText('Costo real (AC)'), '4.800,75');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSave).toHaveBeenCalledWith({
      name: 'Diseño',
      budgetAtCompletion: 10000,
      plannedPercent: 50,
      actualPercent: 62.5,
      actualCost: 4800.75,
    });
  });

  it('starts from the current values of the activity, without rounding them', async () => {
    const user = userEvent.setup();
    const { onSave } = await renderForm({ activity: { ...DESIGN, plannedPercent: 33.333 } });

    expect(screen.getByRole('header', { name: 'Editar actividad' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Presupuesto (BAC)')).toHaveDisplayValue('10000');
    expect(screen.getByLabelText('% planificado a la fecha de corte')).toHaveDisplayValue('33,333');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSave).toHaveBeenCalledWith({
      name: 'Diseño',
      budgetAtCompletion: 10000,
      plannedPercent: 33.333,
      actualPercent: 60,
      actualCost: 4800,
    });
  });

  it('sends what is not a number for the API to reject (D-031)', async () => {
    const user = userEvent.setup();
    const { onSave } = await renderForm({ activity: DESIGN });

    await user.clear(screen.getByLabelText('Costo real (AC)'));
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ actualCost: Number.NaN }));
  });

  it('shows the messages of the API under their fields and the rest on top', async () => {
    const error = new ApiError(400, [ACTUAL_COST_NEGATIVE, UNKNOWN_FIELD], {
      actualCost: [ACTUAL_COST_NEGATIVE],
      color: [UNKNOWN_FIELD],
    });
    await renderForm({ activity: DESIGN, error });

    expect(screen.getByLabelText('Costo real (AC)')).toHaveProp(
      'accessibilityHint',
      ACTUAL_COST_NEGATIVE,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(UNKNOWN_FIELD);
    expect(screen.getByRole('alert')).not.toHaveTextContent(ACTUAL_COST_NEGATIVE);
  });
});
