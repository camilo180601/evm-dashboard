import type {
  ActivityResponseDto,
  ProjectResponseDto,
  ProjectSummaryDto,
} from './dto/project-response.dto';
import type { Activity } from './schemas/activity.schema';
import type { ProjectDocument } from './schemas/project.schema';

export function toActivityResponse(activity: Activity): ActivityResponseDto {
  return {
    id: activity._id.toString(),
    name: activity.name,
    budgetAtCompletion: activity.budgetAtCompletion,
    plannedPercent: activity.plannedPercent,
    actualPercent: activity.actualPercent,
    actualCost: activity.actualCost,
  };
}

export function toProjectResponse(project: ProjectDocument): ProjectResponseDto {
  return {
    id: project._id.toString(),
    name: project.name,
    description: project.description,
    statusDate: project.statusDate,
    activities: project.activities.map(toActivityResponse),
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function toProjectSummary(project: ProjectDocument): ProjectSummaryDto {
  const { activities, ...summary } = toProjectResponse(project);
  return { ...summary, activityCount: activities.length };
}
