import type { ProjectIndicatorsResponse } from '@evm-dashboard/contracts';
import { render, screen, userEvent, within } from '@testing-library/react-native';
import { ApiError, NETWORK_ERROR_MESSAGE, networkError } from '../api/api-error';
import type { Resource } from '../hooks/use-resource';
import {
  AHEAD_WITHOUT_PLANNED_VALUE_SPI,
  BEHIND_SPI,
  INDICATORS,
  NOT_APPLICABLE_CPI,
} from '../test-support/fixtures';
import { IndicatorsPanel } from './IndicatorsPanel';

function indicatorsOf(
  data: ProjectIndicatorsResponse | null,
  overrides: Partial<Resource<ProjectIndicatorsResponse>> = {},
): Resource<ProjectIndicatorsResponse> {
  return { data, loading: false, error: null, reload: jest.fn(), ...overrides };
}

function withProject(project: Partial<ProjectIndicatorsResponse['project']>) {
  return { ...INDICATORS, project: { ...INDICATORS.project, ...project } };
}

describe('IndicatorsPanel', () => {
  it('shows the cost and schedule verdicts of the API in large cards', async () => {
    await render(<IndicatorsPanel indicators={indicatorsOf(INDICATORS)} />);

    expect(screen.getByText('Al 2026-12-15')).toBeOnTheScreen();
    expect(screen.getByTestId('project-cpi')).toHaveAccessibleName(
      'Costo, Bajo presupuesto, CPI 1,25',
    );
    expect(screen.getByTestId('project-spi')).toHaveAccessibleName(
      'Cronograma, Adelantado, SPI 1,20',
    );
    expect(
      within(screen.getByTestId('project-cpi')).getByText('✓ Bajo presupuesto'),
    ).toBeOnTheScreen();
  });

  it('shows a bad verdict with the cross, whatever its value (D-006)', async () => {
    await render(
      <IndicatorsPanel
        indicators={indicatorsOf(withProject({ schedulePerformanceIndex: BEHIND_SPI }))}
      />,
    );

    expect(within(screen.getByTestId('project-spi')).getByText('✗ Atrasado')).toBeOnTheScreen();
    expect(screen.getByTestId('project-spi')).toHaveAccessibleName(
      'Cronograma, Atrasado, SPI 0,97',
    );
  });

  it('explains an index without value, keeping the status the API decided', async () => {
    await render(
      <IndicatorsPanel
        indicators={indicatorsOf(
          withProject({
            costPerformanceIndex: NOT_APPLICABLE_CPI,
            schedulePerformanceIndex: AHEAD_WITHOUT_PLANNED_VALUE_SPI,
          }),
        )}
      />,
    );

    expect(screen.getByTestId('project-cpi')).toHaveAccessibleName(
      'Costo, No aplica, CPI: sin valor, Sin costo real (AC = 0)',
    );
    expect(within(screen.getByTestId('project-cpi')).getByText('⊘ No aplica')).toBeOnTheScreen();
    expect(within(screen.getByTestId('project-spi')).getByText('✓ Adelantado')).toBeOnTheScreen();
  });

  it('lists the eight figures of the project in es-CO', async () => {
    await render(<IndicatorsPanel indicators={indicatorsOf(INDICATORS)} />);

    expect(screen.getByTestId('metric-BAC')).toHaveAccessibleName('BAC, Presupuesto total, 10.000');
    expect(screen.getByTestId('metric-CV')).toHaveAccessibleName('CV, Variación de costo, 1.200');
    expect(screen.getByTestId('metric-EAC')).toHaveAccessibleName(
      'EAC, Estimado al completar, 8.000',
    );
    expect(within(screen.getByTestId('metric-SV')).getByText('EV − PV')).toBeOnTheScreen();
  });

  it('says the indicators are being recalculated while keeping the last ones (D-010)', async () => {
    await render(<IndicatorsPanel indicators={indicatorsOf(INDICATORS, { loading: true })} />);

    expect(screen.getByText('Recalculando…')).toBeOnTheScreen();
    expect(screen.getByTestId('project-cpi')).toBeOnTheScreen();
  });

  it('shows a loading state before the first calculation arrives', async () => {
    await render(<IndicatorsPanel indicators={indicatorsOf(null, { loading: true })} />);

    expect(screen.getByLabelText('Calculando indicadores…')).toBeOnTheScreen();
  });

  it('says clearly that the indicators are unavailable on a 503, and can retry', async () => {
    const user = userEvent.setup();
    const indicators = indicatorsOf(null, {
      error: new ApiError(503, ['El servicio de cálculo de indicadores no está disponible']),
    });
    await render(<IndicatorsPanel indicators={indicators} />);

    expect(screen.getByRole('alert')).toHaveTextContent('⚠ Indicadores no disponibles');
    expect(
      screen.getByText(/Puedes seguir editando el proyecto y sus actividades/),
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Reintentar indicadores' }));

    expect(indicators.reload).toHaveBeenCalledTimes(1);
  });

  it('shows any other failure with the message of the error', async () => {
    await render(<IndicatorsPanel indicators={indicatorsOf(null, { error: networkError() })} />);

    expect(screen.getByText('No se pudieron cargar los indicadores')).toBeOnTheScreen();
    expect(screen.getByText(NETWORK_ERROR_MESSAGE)).toBeOnTheScreen();
  });
});
