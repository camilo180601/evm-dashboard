import { render, screen } from '@testing-library/react-native';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('disables both buttons while the deletion runs', async () => {
    await render(
      <ConfirmDialog
        visible
        title="Eliminar proyecto"
        message="Se eliminará “Portal de clientes”."
        confirmLabel="Eliminar"
        pending
        error={null}
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Eliminando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });
});
