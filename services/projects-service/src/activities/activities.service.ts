import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import type { ActivityResponseDto } from '../projects/dto/project-response.dto';
import { toActivityResponse } from '../projects/project.mapper';
import { projectNotFound } from '../projects/projects.service';
import { Project, type ProjectDocument } from '../projects/schemas/project.schema';
import type { CreateActivityDto } from './dto/create-activity.dto';
import type { UpdateActivityDto } from './dto/update-activity.dto';

const AFTER_UPDATE = { returnDocument: 'after', runValidators: true } as const;
const POSITIONAL_ACTIVITY_PATH = 'activities.$';

function activityNotFound(projectId: string, activityId: string): NotFoundException {
  return new NotFoundException(`Activity ${activityId} not found in project ${projectId}`);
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
    if (project === null) {
      throw projectNotFound(projectId);
    }
    return this.activityOf(project, activityId.toString());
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
    if (project === null) {
      throw await this.notFound(projectId, activityId);
    }
    return this.activityOf(project, activityId);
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

  private activityOf(project: ProjectDocument, activityId: string): ActivityResponseDto {
    const activity = project.activities.find(({ _id }) => _id.toString() === activityId);
    if (activity === undefined) {
      throw activityNotFound(project._id.toString(), activityId);
    }
    return toActivityResponse(activity);
  }
}
