import type { ProjectResponse, ProjectSummary } from '@evm-dashboard/contracts';
import { render, screen, waitFor } from '@testing-library/react-native';
import type { ApiClient } from '../api/api-client';
import { ApiError } from '../api/api-error';
import { discardChartTimers, setupUser } from '../test-support/chart-timers';
import { fakeClient, withClient } from '../test-support/fake-client';
import {
  DESIGN,
  INDICATORS,
  PROJECT,
  PROJECT_SUMMARY,
  SECOND_PROJECT,
  SECOND_PROJECT_SUMMARY,
} from '../test-support/fixtures';
import { setMediumWindow, setNarrowWindow, setWideWindow } from '../test-support/window';
import { DashboardScreen } from './DashboardScreen';

const NAME_EMPTY = 'El nombre no puede estar vacío';
const PROJECTS_BY_ID = new Map([PROJECT, SECOND_PROJECT].map((project) => [project.id, project]));

/** listProjects answers each call with the next list, and keeps answering the last one. */
function listing(first: ProjectSummary[], ...later: ProjectSummary[][]) {
  const listProjects = jest.fn<Promise<ProjectSummary[]>, []>();
  listProjects.mockResolvedValue(later.at(-1) ?? first);
  [first, ...later].forEach((list) => listProjects.mockResolvedValueOnce(list));
  return listProjects;
}

function projectsById(projects: Map<string, ProjectResponse> = PROJECTS_BY_ID) {
  return jest.fn((projectId: string) => {
    const project = projects.get(projectId);
    return project === undefined
      ? Promise.reject(new ApiError(404, ['Proyecto no encontrado']))
      : Promise.resolve(project);
  });
}

async function renderScreen(overrides: Partial<ApiClient>) {
  const client = fakeClient({ getProject: projectsById(), ...overrides });
  await render(<DashboardScreen />, { wrapper: withClient(client) });
  return client;
}

describe('DashboardScreen', () => {
  discardChartTimers();

  beforeEach(setNarrowWindow);

  it('selects the first project and shows it under a picker on a narrow screen', async () => {
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY]) });

    expect(await screen.findByRole('header', { name: 'Portal de clientes' })).toBeOnTheScreen();
    expect(screen.getByText('Fecha de corte: 2026-12-15')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Cambiar de proyecto' })).toHaveTextContent(
      'Portal de clientes ▾',
    );
  });

  it('switches project from the sidebar on a wide screen', async () => {
    setWideWindow();
    const user = setupUser();
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY]) });

    await user.press(await screen.findByRole('button', { name: /App de inventario/ }));

    expect(await screen.findByRole('header', { name: 'App de inventario' })).toBeOnTheScreen();
    expect(screen.getByText('Control de bodegas')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Cambiar de proyecto' })).not.toBeOnTheScreen();
  });

  it('keeps the picker on top but shows the activities table between 900 and 1250 px (D-036)', async () => {
    setMediumWindow();
    await renderScreen({
      listProjects: listing([PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY]),
      getIndicators: jest.fn(() => Promise.resolve(INDICATORS)),
    });

    expect(await screen.findByRole('button', { name: 'Cambiar de proyecto' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /App de inventario/ })).not.toBeOnTheScreen();
    expect(await screen.findByRole('tab', { name: 'Indicadores' })).toBeSelected();
  });

  it('invites to create the first project when there are none', async () => {
    const getProject = projectsById();
    await renderScreen({ listProjects: listing([]), getProject });

    expect(
      await screen.findByText('Aún no hay proyectos. Crea el primero con “+ Nuevo”.'),
    ).toBeOnTheScreen();
    expect(getProject).not.toHaveBeenCalled();
  });

  it('creates a project, reloads the list and selects the new project', async () => {
    const user = setupUser();
    const listProjects = listing([PROJECT_SUMMARY], [PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY]);
    const createProject = jest.fn(() => Promise.resolve(SECOND_PROJECT));
    await renderScreen({ listProjects, createProject });
    await screen.findByRole('header', { name: 'Portal de clientes' });

    await user.press(screen.getByRole('button', { name: 'Cambiar de proyecto' }));
    await user.press(screen.getByRole('button', { name: 'Crear proyecto' }));
    await user.type(screen.getByLabelText('Nombre'), 'App de inventario');
    await user.type(screen.getByLabelText('Descripción (opcional)'), 'Control de bodegas');
    await user.clear(screen.getByLabelText('Fecha de corte (AAAA-MM-DD)'));
    await user.type(screen.getByLabelText('Fecha de corte (AAAA-MM-DD)'), '2026-11-30');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(createProject).toHaveBeenCalledWith({
      name: 'App de inventario',
      description: 'Control de bodegas',
      statusDate: '2026-11-30',
    });
    expect(await screen.findByRole('header', { name: 'App de inventario' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Nuevo proyecto' })).not.toBeOnTheScreen();
    expect(listProjects).toHaveBeenCalledTimes(2);
  });

  it('keeps the form open with the message of the API under the field that failed', async () => {
    const user = setupUser();
    const createProject = jest.fn(() =>
      Promise.reject(new ApiError(400, [NAME_EMPTY], { name: [NAME_EMPTY] })),
    );
    await renderScreen({ listProjects: listing([]), createProject });

    await user.press(await screen.findByRole('button', { name: 'Crear proyecto' }));
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(NAME_EMPTY)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Nuevo proyecto' })).toBeOnTheScreen();
  });

  it('closes the form without saving on "Cancelar"', async () => {
    const user = setupUser();
    const updateProject = jest.fn();
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY]), updateProject });

    await user.press(await screen.findByRole('button', { name: 'Editar proyecto' }));
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('header', { name: 'Editar proyecto' })).not.toBeOnTheScreen();
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('edits the selected project and shows the saved values', async () => {
    const user = setupUser();
    const renamed = { ...PROJECT, name: 'Portal de proveedores' };
    const projects = new Map(PROJECTS_BY_ID);
    const getProject = projectsById(projects);
    const updateProject = jest.fn(() => {
      projects.set(PROJECT.id, renamed);
      return Promise.resolve(renamed);
    });
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY]), getProject, updateProject });

    await user.press(await screen.findByRole('button', { name: 'Editar proyecto' }));
    await user.clear(screen.getByLabelText('Nombre'));
    await user.type(screen.getByLabelText('Nombre'), 'Portal de proveedores');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(updateProject).toHaveBeenCalledWith(PROJECT.id, {
      name: 'Portal de proveedores',
      description: null,
      statusDate: '2026-12-15',
    });
    expect(await screen.findByRole('header', { name: 'Portal de proveedores' })).toBeOnTheScreen();
  });

  it('deletes the selected project after confirming and selects the next one', async () => {
    const user = setupUser();
    const deleteProject = jest.fn(() => Promise.resolve());
    const getProject = projectsById();
    await renderScreen({
      listProjects: listing([PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY], [SECOND_PROJECT_SUMMARY]),
      getProject,
      deleteProject,
    });

    await user.press(await screen.findByRole('button', { name: 'Eliminar proyecto' }));
    expect(screen.getByText(/Se eliminará “Portal de clientes”/)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Eliminar' }));

    expect(deleteProject).toHaveBeenCalledWith(PROJECT.id);
    expect(await screen.findByRole('header', { name: 'App de inventario' })).toBeOnTheScreen();
    expect(screen.queryByText(/Se eliminará/)).not.toBeOnTheScreen();
    await waitFor(() => expect(getProject).toHaveBeenLastCalledWith(SECOND_PROJECT.id));
    // The deleted project is never requested again while the list reloads.
    expect(getProject.mock.calls.filter(([projectId]) => projectId === PROJECT.id)).toHaveLength(1);
  });

  it('keeps the confirmation open with the error when the deletion fails', async () => {
    const user = setupUser();
    const deleteProject = jest.fn(() =>
      Promise.reject(new ApiError(404, ['Proyecto no encontrado'])),
    );
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY]), deleteProject });

    await user.press(await screen.findByRole('button', { name: 'Eliminar proyecto' }));
    await user.press(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByText('Proyecto no encontrado')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText(/Se eliminará/)).not.toBeOnTheScreen();
  });

  it('reloads the project, its indicators and the list after an activity is saved (D-010)', async () => {
    const user = setupUser();
    const recalculated = {
      ...INDICATORS.project.costPerformanceIndex,
      value: 1.5,
    };
    const getIndicators = jest
      .fn()
      .mockResolvedValueOnce(INDICATORS)
      .mockResolvedValue({
        ...INDICATORS,
        activities: INDICATORS.activities.map((activity) => ({
          ...activity,
          indicators: { ...activity.indicators, costPerformanceIndex: recalculated },
        })),
      });
    const listProjects = listing([PROJECT_SUMMARY]);
    const getProject = projectsById();
    const updateActivity = jest.fn(() => Promise.resolve({ ...DESIGN, actualCost: 4000 }));
    await renderScreen({ listProjects, getProject, getIndicators, updateActivity });

    expect(await screen.findByLabelText('1,25, Bajo presupuesto')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Editar actividad Diseño' }));
    await user.clear(screen.getByLabelText('Costo real (AC)'));
    await user.type(screen.getByLabelText('Costo real (AC)'), '4.000');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByLabelText('1,50, Bajo presupuesto')).toBeOnTheScreen();
    expect(getIndicators).toHaveBeenCalledTimes(2);
    expect(getProject).toHaveBeenCalledTimes(2);
    expect(listProjects).toHaveBeenCalledTimes(2);
  });

  it('keeps the project and its activities editable when the indicators answer 503', async () => {
    const user = setupUser();
    const getIndicators = jest.fn(() =>
      Promise.reject(
        new ApiError(503, ['El servicio de cálculo de indicadores no está disponible']),
      ),
    );
    const updateActivity = jest.fn(() => Promise.resolve({ ...DESIGN, actualCost: 4000 }));
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY]), getIndicators, updateActivity });

    expect(await screen.findByRole('alert')).toHaveTextContent('⚠ Indicadores no disponibles');
    expect(
      screen.queryByRole('header', { name: 'PV, EV y AC por actividad' }),
    ).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Editar actividad Diseño' }));
    await user.clear(screen.getByLabelText('Costo real (AC)'));
    await user.type(screen.getByLabelText('Costo real (AC)'), '4.000');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(updateActivity).toHaveBeenCalledWith(
      PROJECT.id,
      DESIGN.id,
      expect.objectContaining({ actualCost: 4000 }),
    );
    expect(screen.queryByRole('header', { name: 'Editar actividad' })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Editar proyecto' })).toBeEnabled();
  });

  it('shows the verdicts, the figures and the chart of the selected project', async () => {
    await renderScreen({
      listProjects: listing([PROJECT_SUMMARY]),
      getIndicators: jest.fn(() => Promise.resolve(INDICATORS)),
    });

    expect(await screen.findByText('✓ Bajo presupuesto')).toBeOnTheScreen();
    expect(screen.getByText('✓ Adelantado')).toBeOnTheScreen();
    expect(screen.getByTestId('metric-EAC')).toHaveAccessibleName(
      'EAC, Estimado al completar, 8.000',
    );
    expect(screen.getByRole('header', { name: 'PV, EV y AC por actividad' })).toBeOnTheScreen();
  });

  it('offers to retry when the selected project cannot be loaded', async () => {
    const user = setupUser();
    const getProject = jest
      .fn()
      .mockRejectedValueOnce(new ApiError(503, ['Servicio no disponible']))
      .mockResolvedValue(PROJECT);
    await renderScreen({ listProjects: listing([PROJECT_SUMMARY]), getProject });

    expect(await screen.findByText('No se pudo cargar el proyecto')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('header', { name: 'Portal de clientes' })).toBeOnTheScreen();
  });
});
