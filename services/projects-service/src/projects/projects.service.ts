import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { errorMessages } from '../common/error-messages';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { ProjectResponseDto, ProjectSummaryDto } from './dto/project-response.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';
import { toProjectResponse, toProjectSummary } from './project.mapper';
import { Project, type ProjectDocument } from './schemas/project.schema';

const NEWEST_FIRST = { createdAt: 'desc', _id: 'desc' } as const;

export function projectNotFound(projectId: string): NotFoundException {
  return new NotFoundException(errorMessages.projectNotFound(projectId));
}

@Injectable()
export class ProjectsService {
  constructor(@InjectModel(Project.name) private readonly projectModel: Model<Project>) {}

  async create(project: CreateProjectDto): Promise<ProjectResponseDto> {
    return toProjectResponse(await this.projectModel.create(project));
  }

  async findAll(): Promise<ProjectSummaryDto[]> {
    const projects = await this.projectModel.find().sort(NEWEST_FIRST).exec();
    return projects.map(toProjectSummary);
  }

  async findOne(projectId: string): Promise<ProjectResponseDto> {
    return toProjectResponse(await this.findDocument(projectId));
  }

  async update(projectId: string, changes: UpdateProjectDto): Promise<ProjectResponseDto> {
    const project = await this.projectModel
      .findByIdAndUpdate(projectId, changes, { returnDocument: 'after', runValidators: true })
      .exec();
    if (project === null) {
      throw projectNotFound(projectId);
    }
    return toProjectResponse(project);
  }

  /** Deleting the project deletes its embedded activities (D-003). */
  async remove(projectId: string): Promise<void> {
    const project = await this.projectModel.findByIdAndDelete(projectId).exec();
    if (project === null) {
      throw projectNotFound(projectId);
    }
  }

  async findDocument(projectId: string): Promise<ProjectDocument> {
    const project = await this.projectModel.findById(projectId).exec();
    if (project === null) {
      throw projectNotFound(projectId);
    }
    return project;
  }
}
