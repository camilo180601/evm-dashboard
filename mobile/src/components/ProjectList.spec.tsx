import type { ProjectSummary } from '@evm-dashboard/contracts';
import { render, screen, userEvent } from '@testing-library/react-native';
import { ApiError, NETWORK_ERROR_MESSAGE } from '../api/api-error';
import type { Resource } from '../hooks/use-resource';
import { PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY } from '../test-support/fixtures';
import { describeActivityCount, ProjectList } from './ProjectList';
import { ProjectPicker } from './ProjectPicker';

function loaded(data: ProjectSummary[] | null, error: ApiError | null = null) {
  const projects: Resource<ProjectSummary[]> = { data, error, loading: false, reload: jest.fn() };
  return projects;
}

const BOTH = [PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY];

describe('describeActivityCount', () => {
  it.each([
    [0, 'Sin actividades'],
    [1, '1 actividad'],
    [3, '3 actividades'],
  ])('describes %i activities as "%s"', (count, text) => {
    expect(describeActivityCount(count)).toBe(text);
  });
});

describe('ProjectList', () => {
  it('marks the selected project', async () => {
    await render(
      <ProjectList
        projects={loaded(BOTH)}
        selectedId={SECOND_PROJECT_SUMMARY.id}
        onSelect={jest.fn()}
        onCreate={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /App de inventario/ })).toBeSelected();
    expect(screen.getByRole('button', { name: /Portal de clientes/ })).not.toBeSelected();
    expect(screen.getByText('Sin actividades')).toBeOnTheScreen();
  });

  it('shows the loading state only before the first list arrives', async () => {
    const loading = { ...loaded(null), loading: true };
    await render(
      <ProjectList
        projects={loading}
        selectedId={null}
        onSelect={jest.fn()}
        onCreate={jest.fn()}
      />,
    );

    expect(screen.getByLabelText('Cargando proyectos…')).toBeOnTheScreen();
  });

  it('offers to retry when the list cannot be loaded', async () => {
    const user = userEvent.setup();
    const projects = loaded(null, new ApiError(null, [NETWORK_ERROR_MESSAGE]));
    await render(
      <ProjectList
        projects={projects}
        selectedId={null}
        onSelect={jest.fn()}
        onCreate={jest.fn()}
      />,
    );

    expect(screen.getByText('No se pudieron cargar los proyectos')).toBeOnTheScreen();
    expect(screen.getByText(NETWORK_ERROR_MESSAGE)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(projects.reload).toHaveBeenCalledTimes(1);
  });
});

describe('ProjectPicker', () => {
  it('selects a project from the list and closes it', async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    await render(
      <ProjectPicker
        projects={loaded(BOTH)}
        selectedId={PROJECT_SUMMARY.id}
        onSelect={onSelect}
        onCreate={jest.fn()}
      />,
    );

    await user.press(screen.getByRole('button', { name: 'Cambiar de proyecto' }));
    await user.press(screen.getByRole('button', { name: /App de inventario/ }));

    expect(onSelect).toHaveBeenCalledWith(SECOND_PROJECT_SUMMARY.id);
    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeOnTheScreen();
  });

  it('closes without selecting on "Cerrar"', async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    await render(
      <ProjectPicker
        projects={loaded([])}
        selectedId={null}
        onSelect={onSelect}
        onCreate={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Cambiar de proyecto' })).toHaveTextContent(
      'Elegir proyecto ▾',
    );
    await user.press(screen.getByRole('button', { name: 'Cambiar de proyecto' }));
    await user.press(screen.getByRole('button', { name: 'Cerrar' }));

    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeOnTheScreen();
    expect(onSelect).not.toHaveBeenCalled();
  });
});
