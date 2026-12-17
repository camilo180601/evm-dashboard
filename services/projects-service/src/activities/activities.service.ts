import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { errorMessages } from '../common/error-messages';
import type { ActivityResponseDto } from '../projects/dto/project-response.dto';
import { toActivityResponse } from '../projects/project.mapper';
import { projectNotFound } from '../projects/projects.service';
import type { Activity } from '../projects/schemas/activity.schema';
import { Project, type ProjectDocument } from '../projects/schemas/project.schema';
import type { CreateActivityDto } from './dto/create-activity.dto';
import type { UpdateActivityDto } from './dto/update-activity.dto';

const AFTER_UPDATE = { returnDocument: 'after', runValidators: true } as const;
const POSITIONAL_ACTIVITY_PATH = 'activities.$';

function activityNotFound(projectId: string, activityId: string): NotFoundException {
  return new NotFoundException(errorMessages.activityNotFound(projectId, activityId));
}

/** Sets only the fields sent, on the activity matched by the positional operator. */
function positionalChanges(changes: UpdateActivityDto): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(changes).map(([field, value]) => [
      `${POSITIONAL_ACTIVITY_PATH}.${field}`,
      value,
    ]),
  );
}

/**
 * The activity with that id in the project returned by an update, or undefined when the update
 * matched no project. The lookup and the not-found case are one check, so no branch is unreachable.
 */
function findActivity(project: ProjectDocument | null, activityId: string): Activity | undefined {
  return project?.activities.find(({ _id }) => _id.toString() === activityId);
}

/**
 * Activities are embedded in their project (D-003), so every change is a single atomic update of
 * the project document.
 */
@Injectable()
export class ActivitiesService {
  constructor(@InjectModel(Project.name) private readonly projectModel: Model<Project>) {}

  async create(projectId: string, activity: CreateActivityDto): Promise<ActivityResponseDto> {
    const activityId = new Types.ObjectId();
    const project = await this.projectModel
      .findByIdAndUpdate(
        projectId,
        { $push: { activities: { _id: activityId, ...activity } } },
        AFTER_UPDATE,
      )
      .exec();
    const created = findActivity(project, activityId.toString());
    if (created === undefined) {
      throw projectNotFound(projectId);
    }
    return toActivityResponse(created);
  }

  async update(
    projectId: string,
    activityId: string,
    changes: UpdateActivityDto,
  ): Promise<ActivityResponseDto> {
    const project = await this.projectModel
      .findOneAndUpdate(
        { _id: projectId, 'activities._id': activityId },
        { $set: positionalChanges(changes) },
        AFTER_UPDATE,
      )
      .exec();
    const updated = findActivity(project, activityId);
    if (updated === undefined) {
      throw await this.notFound(projectId, activityId);
    }
    return toActivityResponse(updated);
  }

  async remove(projectId: string, activityId: string): Promise<void> {
    const project = await this.projectModel
      .findOneAndUpdate(
        { _id: projectId, 'activities._id': activityId },
        { $pull: { activities: { _id: activityId } } },
      )
      .exec();
    if (project === null) {
      throw await this.notFound(projectId, activityId);
    }
  }

  /** Tells apart a missing project from a missing activity in an existing project. */
  private async notFound(projectId: string, activityId: string): Promise<NotFoundException> {
    const projectExists = (await this.projectModel.exists({ _id: projectId }).exec()) !== null;
    return projectExists ? activityNotFound(projectId, activityId) : projectNotFound(projectId);
  }
}
