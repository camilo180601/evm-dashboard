import { render, screen, userEvent } from '@testing-library/react-native';
import { ApiError, NETWORK_ERROR_MESSAGE, networkError } from '../api/api-error';
import { SECOND_PROJECT } from '../test-support/fixtures';
import { todayIsoDate } from '../utils/dates';
import { ProjectFormModal } from './ProjectFormModal';

const NAME_EMPTY = 'El nombre no puede estar vacío';
const DATE_FORMAT = 'La fecha de corte debe tener el formato AAAA-MM-DD';

async function renderForm(overrides: Partial<Parameters<typeof ProjectFormModal>[0]> = {}) {
  const props = {
    project: null,
    pending: false,
    error: null,
    onSave: jest.fn(),
    onCancel: jest.fn(),
    ...overrides,
  };
  await render(<ProjectFormModal {...props} />);
  return props;
}

describe('ProjectFormModal', () => {
  it('creates a project with today as the default status date and no description', async () => {
    const user = userEvent.setup();
    const { onSave } = await renderForm();

    expect(screen.getByRole('header', { name: 'Nuevo proyecto' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Nombre'), 'Portal de clientes');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSave).toHaveBeenCalledWith({
      name: 'Portal de clientes',
      description: null,
      statusDate: todayIsoDate(),
    });
  });

  it('edits a project starting from its current values', async () => {
    const user = userEvent.setup();
    const { onSave } = await renderForm({ project: SECOND_PROJECT });

    expect(screen.getByRole('header', { name: 'Editar proyecto' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Nombre')).toHaveDisplayValue('App de inventario');
    await user.clear(screen.getByLabelText('Fecha de corte (AAAA-MM-DD)'));
    await user.type(screen.getByLabelText('Fecha de corte (AAAA-MM-DD)'), '2026-12-31');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSave).toHaveBeenCalledWith({
      name: 'App de inventario',
      description: 'Control de bodegas',
      statusDate: '2026-12-31',
    });
  });

  it('sends null when the description is cleared', async () => {
    const user = userEvent.setup();
    const { onSave } = await renderForm({ project: SECOND_PROJECT });

    await user.clear(screen.getByLabelText('Descripción (opcional)'));
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ description: null }));
  });

  it('puts today in the status date with the "Hoy" button', async () => {
    const user = userEvent.setup();
    await renderForm({ project: SECOND_PROJECT });

    await user.press(screen.getByRole('button', { name: 'Usar la fecha de hoy' }));

    expect(screen.getByLabelText('Fecha de corte (AAAA-MM-DD)')).toHaveDisplayValue(todayIsoDate());
  });

  it('shows each message of the API under its field and nowhere else (D-031)', async () => {
    const error = new ApiError(400, [NAME_EMPTY, DATE_FORMAT], {
      name: [NAME_EMPTY],
      statusDate: [DATE_FORMAT],
    });
    await renderForm({ error });

    expect(screen.getByText(NAME_EMPTY)).toBeOnTheScreen();
    expect(screen.getByText(DATE_FORMAT)).toBeOnTheScreen();
    expect(screen.getByLabelText('Nombre')).toHaveProp('accessibilityHint', NAME_EMPTY);
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('shows on top an error that belongs to no field', async () => {
    await renderForm({ error: networkError() });

    expect(screen.getByRole('alert')).toHaveTextContent(NETWORK_ERROR_MESSAGE);
  });

  it('disables both buttons while saving', async () => {
    await renderForm({ pending: true });

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });

  it('closes without saving on "Cancelar"', async () => {
    const user = userEvent.setup();
    const { onSave, onCancel } = await renderForm();

    await user.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
