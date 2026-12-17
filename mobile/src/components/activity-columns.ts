import type {
  ActivityInput,
  EvmIndicators,
  Forecast,
  PerformanceIndex,
} from '@evm-dashboard/contracts';
import { formatMoney, formatPercent } from '../theme/formatters';
import type { PerformanceStatus } from '../theme/status-appearance';

/** The two views of the activities table (D-032). */
export enum ActivityTableView {
  INDICATORS = 'indicators',
  INPUTS = 'inputs',
}

export const ACTIVITY_TABLE_TABS = [
  { value: ActivityTableView.INDICATORS, label: 'Indicadores' },
  { value: ActivityTableView.INPUTS, label: 'Datos' },
];

export enum IndicatorKind {
  MONEY = 'money',
  INDEX = 'index',
  FORECAST = 'forecast',
}

interface ColumnHeader {
  abbreviation: string;
  /** Read by screen readers and shown in the cards next to the abbreviation. */
  name: string;
  /** Share of the width of the table: columns grow and shrink with the screen (D-032). */
  flex: number;
}

/** An indicator of an activity: the table and the cards show the same eight, in this order. */
export type IndicatorColumn = ColumnHeader &
  (
    | {
        kind: IndicatorKind.MONEY;
        amount: (activity: ActivityInput, indicators: EvmIndicators) => number;
      }
    | {
        kind: IndicatorKind.INDEX;
        /** Prefix of the test id of its badge, followed by the activity id. */
        testIdPrefix: string;
        index: (indicators: EvmIndicators) => PerformanceIndex<PerformanceStatus>;
      }
    | { kind: IndicatorKind.FORECAST; forecast: (indicators: EvmIndicators) => Forecast }
  );

/** An input of an activity, shown as it was entered. */
export interface InputColumn extends ColumnHeader {
  format: (activity: ActivityInput) => string;
}

const AMOUNT_FLEX = 1;
const INDEX_FLEX = 1.6;
export const NAME_FLEX = 1.5;

export const INDICATOR_COLUMNS: IndicatorColumn[] = [
  {
    kind: IndicatorKind.MONEY,
    abbreviation: 'PV',
    name: 'Valor planificado',
    flex: AMOUNT_FLEX,
    amount: (_activity, indicators) => indicators.plannedValue,
  },
  {
    kind: IndicatorKind.MONEY,
    abbreviation: 'EV',
    name: 'Valor ganado',
    flex: AMOUNT_FLEX,
    amount: (_activity, indicators) => indicators.earnedValue,
  },
  {
    kind: IndicatorKind.MONEY,
    abbreviation: 'AC',
    name: 'Costo real',
    flex: AMOUNT_FLEX,
    amount: (activity) => activity.actualCost,
  },
  {
    kind: IndicatorKind.MONEY,
    abbreviation: 'CV',
    name: 'Variación de costo',
    flex: AMOUNT_FLEX,
    amount: (_activity, indicators) => indicators.costVariance,
  },
  {
    kind: IndicatorKind.MONEY,
    abbreviation: 'SV',
    name: 'Variación de cronograma',
    flex: AMOUNT_FLEX,
    amount: (_activity, indicators) => indicators.scheduleVariance,
  },
  {
    kind: IndicatorKind.INDEX,
    abbreviation: 'CPI',
    name: 'Índice de costo',
    flex: INDEX_FLEX,
    testIdPrefix: 'cpi',
    index: (indicators) => indicators.costPerformanceIndex,
  },
  {
    kind: IndicatorKind.INDEX,
    abbreviation: 'SPI',
    name: 'Índice de cronograma',
    flex: INDEX_FLEX,
    testIdPrefix: 'spi',
    index: (indicators) => indicators.schedulePerformanceIndex,
  },
  {
    kind: IndicatorKind.FORECAST,
    abbreviation: 'EAC',
    name: 'Estimado al completar',
    flex: AMOUNT_FLEX,
    forecast: (indicators) => indicators.estimateAtCompletion,
  },
  {
    kind: IndicatorKind.FORECAST,
    abbreviation: 'VAC',
    name: 'Variación al completar',
    flex: AMOUNT_FLEX,
    forecast: (indicators) => indicators.varianceAtCompletion,
  },
];

export const INPUT_COLUMNS: InputColumn[] = [
  {
    abbreviation: 'BAC',
    name: 'Presupuesto total',
    flex: AMOUNT_FLEX,
    format: (activity) => formatMoney(activity.budgetAtCompletion),
  },
  {
    abbreviation: '% plan.',
    name: '% planificado a la fecha de corte',
    flex: AMOUNT_FLEX,
    format: (activity) => formatPercent(activity.plannedPercent),
  },
  {
    abbreviation: '% real',
    name: '% real completado',
    flex: AMOUNT_FLEX,
    format: (activity) => formatPercent(activity.actualPercent),
  },
  {
    abbreviation: 'AC',
    name: 'Costo real',
    flex: AMOUNT_FLEX,
    format: (activity) => formatMoney(activity.actualCost),
  },
];

/** Width of the indicator columns together, for the "Calculando…" cell that replaces them. */
export const INDICATORS_FLEX = INDICATOR_COLUMNS.reduce((total, { flex }) => total + flex, 0);
