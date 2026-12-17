import {
  type ActivityWithIndicators,
  CostPerformanceStatus,
  type EvmIndicators,
  type Forecast,
  type PerformanceIndex,
  type ProjectIndicators,
  type ProjectIndicatorsResponse,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { ApiProperty } from '@nestjs/swagger';
import { ActivityResponseDto } from '../../projects/dto/project-response.dto';

/*
 * Second copy of the response classes of evm-service (D-023). Each one implements its interface
 * from packages/contracts, so the compiler catches any drift from the contract.
 */

const REASON_PROPERTY = {
  enum: UndefinedIndicatorReason,
  enumName: 'UndefinedIndicatorReason',
  nullable: true,
  description: 'Why the value is null; null when the value is defined',
};

const REASON_LABEL_PROPERTY = {
  type: String,
  nullable: true,
  description: 'The reason in Spanish, for the project leader; null when the value is defined',
  example: null,
};

export class CostPerformanceIndexDto implements PerformanceIndex<CostPerformanceStatus> {
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'CPI = EV / AC, rounded to 2 decimals. null when AC rounds to 0 (D-033).',
    example: 1.25,
  })
  value!: number | null;

  @ApiProperty({
    enum: CostPerformanceStatus,
    enumName: 'CostPerformanceStatus',
    description:
      'Decided on the rounded value (> 1, = 1, < 1). NOT_APPLICABLE when the CPI is undefined.',
  })
  status!: CostPerformanceStatus;

  @ApiProperty({
    description: 'Interpretation for the project leader',
    example: 'Bajo presupuesto',
  })
  label!: string;

  @ApiProperty(REASON_PROPERTY)
  reason!: UndefinedIndicatorReason | null;

  @ApiProperty(REASON_LABEL_PROPERTY)
  reasonLabel!: string | null;
}

export class SchedulePerformanceIndexDto implements PerformanceIndex<SchedulePerformanceStatus> {
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'SPI = EV / PV, rounded to 2 decimals. null when PV rounds to 0 (D-033).',
    example: 1.2,
  })
  value!: number | null;

  @ApiProperty({
    enum: SchedulePerformanceStatus,
    enumName: 'SchedulePerformanceStatus',
    description:
      'Decided on the rounded value. When PV rounds to 0 it follows the sign of SV, so a null SPI can be AHEAD.',
  })
  status!: SchedulePerformanceStatus;

  @ApiProperty({ description: 'Interpretation for the project leader', example: 'Adelantado' })
  label!: string;

  @ApiProperty(REASON_PROPERTY)
  reason!: UndefinedIndicatorReason | null;

  @ApiProperty(REASON_LABEL_PROPERTY)
  reasonLabel!: string | null;
}

export class ForecastDto implements Forecast {
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Rounded to 2 decimals. null when it cannot be calculated (D-006).',
    example: 8000,
  })
  value!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: '"No aplica" when the value is null; null when it is defined',
    example: null,
  })
  label!: string | null;

  @ApiProperty(REASON_PROPERTY)
  reason!: UndefinedIndicatorReason | null;

  @ApiProperty(REASON_LABEL_PROPERTY)
  reasonLabel!: string | null;
}

export class EvmIndicatorsDto implements EvmIndicators {
  @ApiProperty({ description: 'PV = planned % × BAC', example: 5000 })
  plannedValue!: number;

  @ApiProperty({ description: 'EV = actual % × BAC', example: 6000 })
  earnedValue!: number;

  @ApiProperty({ description: 'CV = EV − AC', example: 1200 })
  costVariance!: number;

  @ApiProperty({ description: 'SV = EV − PV', example: 1000 })
  scheduleVariance!: number;

  @ApiProperty({ type: CostPerformanceIndexDto })
  costPerformanceIndex!: CostPerformanceIndexDto;

  @ApiProperty({ type: SchedulePerformanceIndexDto })
  schedulePerformanceIndex!: SchedulePerformanceIndexDto;

  @ApiProperty({ type: ForecastDto, description: 'EAC = BAC / CPI, with the unrounded CPI' })
  estimateAtCompletion!: ForecastDto;

  @ApiProperty({ type: ForecastDto, description: 'VAC = BAC − EAC' })
  varianceAtCompletion!: ForecastDto;
}

export class ProjectIndicatorsDto extends EvmIndicatorsDto implements ProjectIndicators {
  @ApiProperty({ description: 'Σ BAC of the activities', example: 60000 })
  budgetAtCompletion!: number;

  @ApiProperty({ description: 'Σ AC of the activities', example: 32800 })
  actualCost!: number;
}

export class ActivityWithIndicatorsDto
  extends ActivityResponseDto
  implements ActivityWithIndicators
{
  @ApiProperty({ type: EvmIndicatorsDto, description: 'Indicators calculated by evm-service' })
  indicators!: EvmIndicatorsDto;
}

export class ProjectIndicatorsResponseDto implements ProjectIndicatorsResponse {
  @ApiProperty({ description: 'Project id', example: '6760f0c2a1b2c3d4e5f60718' })
  projectId!: string;

  @ApiProperty({
    description: 'Status (cut-off) date the percentages refer to, YYYY-MM-DD (D-004)',
    format: 'date',
    example: '2026-12-15',
  })
  statusDate!: string;

  @ApiProperty({
    type: [ActivityWithIndicatorsDto],
    description: 'Each activity with its inputs and its indicators, in the project order',
  })
  activities!: ActivityWithIndicatorsDto[];

  @ApiProperty({
    type: ProjectIndicatorsDto,
    description: 'Consolidated by summing BAC, PV, EV and AC; indices are never averaged (D-009)',
  })
  project!: ProjectIndicatorsDto;
}
