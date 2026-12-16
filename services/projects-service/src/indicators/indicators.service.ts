import type { ActivityIndicators, EvmIndicators } from '@evm-dashboard/contracts';
import { Injectable, Logger } from '@nestjs/common';
import { EvmClient, indicatorsInternalError } from '../evm-client/evm-client';
import type { ActivityResponseDto } from '../projects/dto/project-response.dto';
import { toActivityResponse } from '../projects/project.mapper';
import { ProjectsService } from '../projects/projects.service';
import type {
  ActivityWithIndicatorsDto,
  ProjectIndicatorsResponseDto,
} from './dto/project-indicators-response.dto';

function indicatorsById(activities: ActivityIndicators[]): Map<string, EvmIndicators> {
  return new Map(activities.map(({ id, ...indicators }) => [id, indicators]));
}

/**
 * Composes the indicators of a project: reads its activities and asks evm-service, the only place
 * that calculates EVM, for the indicators (D-001, D-010).
 */
@Injectable()
export class IndicatorsService {
  private readonly logger = new Logger(IndicatorsService.name);

  constructor(
    private readonly projectsService: ProjectsService,
    private readonly evmClient: EvmClient,
  ) {}

  async findByProject(projectId: string): Promise<ProjectIndicatorsResponseDto> {
    const project = await this.projectsService.findDocument(projectId);
    const activities = project.activities.map(toActivityResponse);
    const result = await this.evmClient.calculate({ activities });
    const calculated = indicatorsById(result.activities);

    return {
      projectId,
      statusDate: project.statusDate,
      activities: activities.map((activity) => this.withIndicators(activity, calculated)),
      project: result.project,
    };
  }

  /** evm-service must return the indicators of every activity it received. */
  private withIndicators(
    activity: ActivityResponseDto,
    calculated: Map<string, EvmIndicators>,
  ): ActivityWithIndicatorsDto {
    const indicators = calculated.get(activity.id);
    if (indicators === undefined) {
      this.logger.error(`evm-service returned no indicators for activity ${activity.id}`);
      throw indicatorsInternalError();
    }
    return { ...activity, indicators };
  }
}
