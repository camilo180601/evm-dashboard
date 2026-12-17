import type { ActivityInput, ProjectResponse, ProjectSummary } from '@evm-dashboard/contracts';
import { ApiProperty, OmitType } from '@nestjs/swagger';

export class ActivityResponseDto implements ActivityInput {
  @ApiProperty({ description: 'Activity id', example: '6760f0c2a1b2c3d4e5f60719' })
  id!: string;

  @ApiProperty({ description: 'Activity name', example: 'Diseño' })
  name!: string;

  @ApiProperty({ description: 'Budget at completion (BAC)', example: 10000 })
  budgetAtCompletion!: number;

  @ApiProperty({ description: 'Planned progress at the status date, 0 to 100', example: 50 })
  plannedPercent!: number;

  @ApiProperty({ description: 'Actual progress completed, 0 to 100', example: 60 })
  actualPercent!: number;

  @ApiProperty({ description: 'Actual cost (AC) incurred to date', example: 4800 })
  actualCost!: number;
}

export class ProjectResponseDto implements ProjectResponse {
  @ApiProperty({ description: 'Project id', example: '6760f0c2a1b2c3d4e5f60718' })
  id!: string;

  @ApiProperty({ description: 'Project name', example: 'Portal de clientes' })
  name!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Free-text description, null when the project has none',
    example: 'Rediseño del portal de autogestión',
  })
  description!: string | null;

  @ApiProperty({
    description: 'Status (cut-off) date, YYYY-MM-DD',
    format: 'date',
    example: '2026-12-15',
  })
  statusDate!: string;

  @ApiProperty({ type: [ActivityResponseDto], description: 'Activity inputs, without indicators' })
  activities!: ActivityResponseDto[];

  @ApiProperty({
    description: 'When the project was created (UTC)',
    format: 'date-time',
    example: '2026-12-16T15:04:05.000Z',
  })
  createdAt!: string;

  @ApiProperty({
    description: 'When the project or one of its activities last changed (UTC)',
    format: 'date-time',
    example: '2026-12-16T15:04:05.000Z',
  })
  updatedAt!: string;
}

export class ProjectSummaryDto
  extends OmitType(ProjectResponseDto, ['activities'] as const)
  implements ProjectSummary
{
  @ApiProperty({ description: 'Number of activities in the project', example: 3 })
  activityCount!: number;
}
