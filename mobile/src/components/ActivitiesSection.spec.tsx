import {
  type EvmIndicators,
  type ProjectIndicatorsResponse,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { render, screen, userEvent, within } from '@testing-library/react-native';
import type { ApiClient } from '../api/api-client';
import { ApiError } from '../api/api-error';
import type { Resource } from '../hooks/use-resource';
import { fakeClient, withClient } from '../test-support/fake-client';
import {
  DESIGN,
  INDICATORS,
  NOT_APPLICABLE_CPI,
  PROJECT,
  SECOND_PROJECT,
} from '../test-support/fixtures';
import { setNarrowWindow, setWideWindow } from '../test-support/window';
import { ActivitiesSection } from './ActivitiesSection';

const ACTIVITY = `activity-${DESIGN.id}`;
const NBSP = ' ';
const ACTUAL_COST_NEGATIVE = 'El costo real (AC) no puede ser menor que 0';
const NOT_APPLICABLE_FORECAST = {
  value: null,
  label: 'No aplica',
  reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
  reasonLabel: 'Sin costo real (AC = 0)',
};
/** "Diseño" without actual cost: CPI, EAC and VAC have no value (D-006). */
const WITHOUT_COST: Partial<EvmIndicators> = {
  costPerformanceIndex: NOT_APPLICABLE_CPI,
  estimateAtCompletion: NOT_APPLICABLE_FORECAST,
  varianceAtCompletion: NOT_APPLICABLE_FORECAST,
};

function withDesignIndicators(changes: Partial<EvmIndicators>): ProjectIndicatorsResponse {
  return {
    ...INDICATORS,
    activities: INDICATORS.activities.map((activity) => ({
      ...activity,
      indicators: { ...activity.indicators, ...changes },
    })),
  };
}

function indicatorsOf(
  data: ProjectIndicatorsResponse | null,
  overrides: Partial<Resource<ProjectIndicatorsResponse>> = {},
): Resource<ProjectIndicatorsResponse> {
  return { data, loading: false, error: null, reload: jest.fn(), ...overrides };
}

async function renderSection({
  project = PROJECT,
  indicators = indicatorsOf(INDICATORS),
  client = {},
}: {
  project?: typeof PROJECT;
  indicators?: Resource<ProjectIndicatorsResponse>;
  client?: Partial<ApiClient>;
} = {}) {
  const onChanged = jest.fn();
  await render(
    <ActivitiesSection project={project} indicators={indicators} onChanged={onChanged} />,
    { wrapper: withClient(fakeClient(client)) },
  );
  return { onChanged };
}

describe('ActivitiesSection', () => {
  beforeEach(setNarrowWindow);

  it('shows each activity as a card with its inputs and its eight indicators in es-CO', async () => {
    await renderSection();

    const card = within(screen.getByTestId(ACTIVITY));
    expect(card.getByText('Diseño')).toBeOnTheScreen();
    expect(
      card.getByText(`BAC 10.000 · Plan 50${NBSP}% · Real 60${NBSP}% · AC 4.800`),
    ).toBeOnTheScreen();
    const shown = {
      PV: '5.000',
      EV: '6.000',
      AC: '4.800',
      CV: '1.200',
      SV: '1.000',
      CPI: '✓ 1,25 · Bajo presupuesto',
      SPI: '✓ 1,20 · Adelantado',
      EAC: '8.000',
      VAC: '2.000',
    };
    for (const [abbreviation, text] of Object.entries(shown)) {
      expect(screen.getByTestId(`indicator-${abbreviation}-${DESIGN.id}`)).toHaveTextContent(
        `${abbreviation}${text}`,
      );
    }
    expect(screen.getByTestId(`cpi-${DESIGN.id}`)).toHaveAccessibleName('1,25, Bajo presupuesto');
  });

  it('shows a NOT_APPLICABLE index with its reason, as the API returns it (D-006)', async () => {
    await renderSection({ indicators: indicatorsOf(withDesignIndicators(WITHOUT_COST)) });

    expect(screen.getByTestId(`cpi-${DESIGN.id}`)).toHaveTextContent(/No aplica/);
    expect(screen.getByTestId(`cpi-${DESIGN.id}`)).toHaveTextContent(/Sin costo real \(AC = 0\)/);
  });

  it('shows a forecast without value with the label and the reason of the API (D-034)', async () => {
    await renderSection({ indicators: indicatorsOf(withDesignIndicators(WITHOUT_COST)) });

    const eac = within(screen.getByTestId(`indicator-EAC-${DESIGN.id}`));
    expect(eac.getByText('No aplica')).toBeOnTheScreen();
    expect(eac.getByText('Sin costo real (AC = 0)')).toBeOnTheScreen();
  });

  it('says the indicators are being calculated while they reload (D-010)', async () => {
    await renderSection({ indicators: indicatorsOf(INDICATORS, { loading: true }) });

    expect(screen.getByTestId(`indicators-${DESIGN.id}`)).toHaveTextContent('Calculando…');
    expect(screen.queryByTestId(`cpi-${DESIGN.id}`)).not.toBeOnTheScreen();
  });

  describe('on a wide screen', () => {
    beforeEach(setWideWindow);

    it('opens the table on the indicators view, with the eight indicators of each activity', async () => {
      await renderSection();

      expect(screen.getByRole('tab', { name: 'Indicadores' })).toBeSelected();
      expect(screen.getByLabelText('Variación al completar')).toHaveTextContent('VAC');
      const row = within(screen.getByTestId(ACTIVITY));
      for (const figure of ['5.000', '6.000', '4.800', '1.200', '1.000', '8.000', '2.000']) {
        expect(row.getByText(figure)).toBeOnTheScreen();
      }
      expect(row.getByLabelText('1,25, Bajo presupuesto')).toBeOnTheScreen();
      expect(row.getByLabelText('1,20, Adelantado')).toBeOnTheScreen();
      expect(row.queryByText('10.000')).not.toBeOnTheScreen();
      expect(row.getByRole('button', { name: 'Editar actividad Diseño' })).toBeOnTheScreen();
    });

    it('shows the data entered on the data view, with the same actions', async () => {
      const user = userEvent.setup();
      await renderSection();

      await user.press(screen.getByRole('tab', { name: 'Datos' }));

      expect(screen.getByRole('tab', { name: 'Datos' })).toBeSelected();
      const row = within(screen.getByTestId(ACTIVITY));
      expect(row.getByText('10.000')).toBeOnTheScreen();
      expect(row.getByText(`50${NBSP}%`)).toBeOnTheScreen();
      expect(row.getByText(`60${NBSP}%`)).toBeOnTheScreen();
      expect(row.getByText('4.800')).toBeOnTheScreen();
      expect(row.queryByTestId(`cpi-${DESIGN.id}`)).not.toBeOnTheScreen();
      expect(row.getByRole('button', { name: 'Eliminar actividad Diseño' })).toBeOnTheScreen();
    });

    it('shows a forecast without value with the label and the reason of the API (D-034)', async () => {
      await renderSection({ indicators: indicatorsOf(withDesignIndicators(WITHOUT_COST)) });

      const row = within(screen.getByTestId(ACTIVITY));
      expect(row.getAllByText('No aplica')).toHaveLength(2);
      expect(row.getAllByText('Sin costo real (AC = 0)')).toHaveLength(3);
    });

    it('says the indicators of a row are being calculated while they reload (D-010)', async () => {
      await renderSection({ indicators: indicatorsOf(INDICATORS, { loading: true }) });

      expect(screen.getByTestId(`indicators-${DESIGN.id}`)).toHaveTextContent('Calculando…');
    });

    it('shows only the data view, without tabs, when the indicators fail (D-018)', async () => {
      const unavailable = new ApiError(503, ['El servicio de cálculo no está disponible']);
      await renderSection({ indicators: indicatorsOf(null, { error: unavailable }) });

      expect(screen.queryByRole('tab', { name: 'Indicadores' })).not.toBeOnTheScreen();
      expect(within(screen.getByTestId(ACTIVITY)).getByText('10.000')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Editar actividad Diseño' })).toBeEnabled();
    });
  });

  it('keeps the activities editable without CPI and SPI when the indicators fail', async () => {
    const unavailable = new ApiError(503, ['El servicio de cálculo no está disponible']);
    await renderSection({ indicators: indicatorsOf(null, { error: unavailable }) });

    expect(screen.getByTestId(ACTIVITY)).toBeOnTheScreen();
    expect(screen.queryByTestId(`cpi-${DESIGN.id}`)).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Editar actividad Diseño' })).toBeEnabled();
  });

  it('invites to add the first activity when the project has none', async () => {
    await renderSection({ project: SECOND_PROJECT });

    expect(
      screen.getByText(
        'Este proyecto aún no tiene actividades. Agrega la primera con “+ Agregar”.',
      ),
    ).toBeOnTheScreen();
  });

  it('adds an activity and asks to reload', async () => {
    const user = userEvent.setup();
    const createActivity = jest.fn(() => Promise.resolve(DESIGN));
    const { onChanged } = await renderSection({
      project: SECOND_PROJECT,
      client: { createActivity },
    });

    await user.press(screen.getByRole('button', { name: 'Agregar actividad' }));
    await user.type(screen.getByLabelText('Nombre'), 'Diseño');
    await user.type(screen.getByLabelText('Presupuesto (BAC)'), '10.000');
    await user.type(screen.getByLabelText('% planificado a la fecha de corte'), '50');
    await user.type(screen.getByLabelText('% real completado'), '60');
    await user.type(screen.getByLabelText('Costo real (AC)'), '4.800');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(createActivity).toHaveBeenCalledWith(SECOND_PROJECT.id, {
      name: 'Diseño',
      budgetAtCompletion: 10000,
      plannedPercent: 50,
      actualPercent: 60,
      actualCost: 4800,
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('header', { name: 'Nueva actividad' })).not.toBeOnTheScreen();
  });

  it('edits an activity and keeps the form open when the API rejects a field', async () => {
    const user = userEvent.setup();
    const updateActivity = jest
      .fn()
      .mockRejectedValueOnce(
        new ApiError(400, [ACTUAL_COST_NEGATIVE], { actualCost: [ACTUAL_COST_NEGATIVE] }),
      )
      .mockResolvedValue({ ...DESIGN, actualCost: 5000 });
    const { onChanged } = await renderSection({ client: { updateActivity } });

    await user.press(screen.getByRole('button', { name: 'Editar actividad Diseño' }));
    await user.clear(screen.getByLabelText('Costo real (AC)'));
    await user.type(screen.getByLabelText('Costo real (AC)'), '-1');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(ACTUAL_COST_NEGATIVE)).toBeOnTheScreen();
    expect(onChanged).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText('Costo real (AC)'));
    await user.type(screen.getByLabelText('Costo real (AC)'), '5.000');
    await user.press(screen.getByRole('button', { name: 'Guardar' }));

    expect(updateActivity).toHaveBeenLastCalledWith(PROJECT.id, DESIGN.id, {
      name: 'Diseño',
      budgetAtCompletion: 10000,
      plannedPercent: 50,
      actualPercent: 60,
      actualCost: 5000,
    });
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('deletes an activity after confirming and asks to reload', async () => {
    const user = userEvent.setup();
    const deleteActivity = jest.fn(() => Promise.resolve());
    const { onChanged } = await renderSection({ client: { deleteActivity } });

    await user.press(screen.getByRole('button', { name: 'Eliminar actividad Diseño' }));
    expect(screen.getByText(/Se eliminará “Diseño”/)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Eliminar' }));

    expect(deleteActivity).toHaveBeenCalledWith(PROJECT.id, DESIGN.id);
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Se eliminará/)).not.toBeOnTheScreen();
  });
});
