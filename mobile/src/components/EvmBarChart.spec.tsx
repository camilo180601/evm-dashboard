import { render, screen } from '@testing-library/react-native';
import { discardChartTimers } from '../test-support/chart-timers';
import { INDICATORS } from '../test-support/fixtures';
import { EvmBarChart } from './EvmBarChart';

describe('EvmBarChart', () => {
  discardChartTimers();

  it('draws the chart with its legend and the name of each activity', async () => {
    await render(<EvmBarChart activities={INDICATORS.activities} />);

    expect(screen.getByRole('header', { name: 'PV, EV y AC por actividad' })).toBeOnTheScreen();
    expect(screen.getByText('PV · valor planificado')).toBeOnTheScreen();
    expect(screen.getByText('EV · valor ganado')).toBeOnTheScreen();
    expect(screen.getByText('AC · costo real')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Gráfica de barras con el PV, el EV y el AC/)).toBeOnTheScreen();
    expect(screen.getByText('Diseño')).toBeOnTheScreen();
  });

  it('labels the vertical axis in round es-CO steps', async () => {
    await render(<EvmBarChart activities={INDICATORS.activities} />);

    const axisLabels = screen.getAllByText(/^\d{1,3}(\.\d{3})*$/);
    expect(axisLabels.map((label) => label.props.children as string)).toEqual([
      '8.000',
      '6.000',
      '4.000',
      '2.000',
      '0',
    ]);
  });
});
