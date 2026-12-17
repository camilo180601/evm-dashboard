/** Design tokens shared by every component, so no style repeats a raw number or color. */

/** The white of surfaces and of the text over primary and danger buttons. */
const WHITE = '#ffffff';

/** The dark red of error texts and of the "bad" CPI and SPI status: one value, so both match. */
const DARK_RED = '#991b1b';

export const colors = {
  background: '#f8fafc',
  surface: WHITE,
  border: '#e2e8f0',
  text: '#0f172a',
  muted: '#64748b',
  primary: '#1d4ed8',
  onPrimary: WHITE,
  danger: '#b91c1c',
  onDanger: WHITE,
  selected: '#eff6ff',
  overlay: 'rgba(15, 23, 42, 0.45)',
  transparent: 'transparent',
  errorBackground: '#fef2f2',
  errorText: DARK_RED,
  warningBackground: '#fffbeb',
  warningBorder: '#f59e0b',
  warningText: '#92400e',
} as const;

/** CPI and SPI tones: text and border color over a light background (D-006). */
export const statusColors = {
  good: { color: '#166534', background: '#dcfce7' },
  onTarget: { color: '#1e40af', background: '#dbeafe' },
  bad: { color: DARK_RED, background: '#fee2e2' },
  notApplicable: { color: '#4b5563', background: '#f3f4f6' },
} as const;

/** PV, EV and AC in the chart: neutral hues, so no bar reads as good or bad (D-006). */
export const chartColors = {
  plannedValue: '#94a3b8',
  earnedValue: '#4f46e5',
  actualCost: '#d97706',
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** Figures that are being calculated again stay visible but faded (D-010). */
export const reloadingOpacity = 0.5;

export const radius = { sm: 6, md: 10 } as const;

export const fontSize = { sm: 12, md: 14, lg: 16, xl: 20, xxl: 24, display: 28 } as const;

export const layout = {
  /** From this width on, the activities are a table instead of cards (D-032). */
  tableMinWidth: 900,
  /**
   * From this width on, the project list is a sidebar next to the dashboard (D-026). Below it the
   * table takes the whole width: next to the sidebar its eight indicators fit only from here (D-036).
   */
  sidebarMinWidth: 1250,
  sidebarWidth: 280,
  dialogMaxWidth: 480,
} as const;
