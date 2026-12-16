import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import {
  AHEAD_WITHOUT_PLANNED_VALUE_SPI,
  BEHIND_SPI,
  NOT_APPLICABLE_CPI,
  ON_BUDGET_CPI,
  UNDER_BUDGET_CPI,
} from '../test-support/fixtures';
import { StatusBadge } from './StatusBadge';

function badgeStyle() {
  return StyleSheet.flatten(screen.getByTestId('badge').props.style as object) as {
    borderStyle: string;
    backgroundColor: string;
  };
}

describe('StatusBadge', () => {
  it('shows a good status with its icon, the value in es-CO and the label of the API', async () => {
    await render(<StatusBadge testID="badge" index={UNDER_BUDGET_CPI} />);

    expect(screen.getByText('✓ 1,25 · Bajo presupuesto')).toBeOnTheScreen();
    expect(badgeStyle()).toMatchObject({ backgroundColor: '#dcfce7', borderStyle: 'solid' });
  });

  it('shows an on-target status with two decimals', async () => {
    await render(<StatusBadge testID="badge" index={ON_BUDGET_CPI} />);

    expect(screen.getByText('= 1,00 · En presupuesto')).toBeOnTheScreen();
    expect(badgeStyle().backgroundColor).toBe('#dbeafe');
  });

  it('shows a bad status in red', async () => {
    await render(<StatusBadge testID="badge" index={BEHIND_SPI} />);

    expect(screen.getByText('✗ 0,97 · Atrasado')).toBeOnTheScreen();
    expect(badgeStyle().backgroundColor).toBe('#fee2e2');
  });

  it('shows NOT_APPLICABLE in gray with a dashed border and the reason, without a value', async () => {
    await render(<StatusBadge testID="badge" index={NOT_APPLICABLE_CPI} />);

    expect(screen.getByText('⊘ No aplica')).toBeOnTheScreen();
    expect(screen.getByText('Sin costo real (AC = 0)')).toBeOnTheScreen();
    expect(badgeStyle()).toMatchObject({ backgroundColor: '#f3f4f6', borderStyle: 'dashed' });
  });

  it('takes the look from the status even when there is no value (D-006)', async () => {
    await render(<StatusBadge testID="badge" index={AHEAD_WITHOUT_PLANNED_VALUE_SPI} />);

    expect(screen.getByText('✓ Adelantado')).toBeOnTheScreen();
    expect(screen.getByText('Sin valor planificado (PV = 0)')).toBeOnTheScreen();
    expect(badgeStyle().backgroundColor).toBe('#dcfce7');
  });

  it('describes the status for screen readers', async () => {
    await render(<StatusBadge testID="badge" index={NOT_APPLICABLE_CPI} />);

    expect(screen.getByTestId('badge').props.accessibilityLabel).toBe(
      'No aplica, Sin costo real (AC = 0)',
    );
  });
});
