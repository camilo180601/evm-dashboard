import { render, screen } from '@testing-library/react-native';
import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('disables both buttons and shows the pending label while the action runs', async () => {
    await render(
      <ConfirmDialog
        visible
        title="Archivar proyecto"
        message="Se archivará “Portal de clientes”."
        confirmLabel="Archivar"
        pendingLabel="Archivando…"
        pending
        error={null}
        onConfirm={jest.fn()}
        onCancel={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Archivando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });
});
