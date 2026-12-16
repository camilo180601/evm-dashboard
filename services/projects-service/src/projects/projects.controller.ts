import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto, ValidationErrorResponseDto } from '../common/error-response.dto';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectResponseDto, ProjectSummaryDto } from './dto/project-response.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

export const PROJECT_ID_PARAM = 'projectId';

export const PROJECT_ID_DESCRIPTION = 'Project id (24-character hexadecimal ObjectId)';
const INVALID_PROJECT_DESCRIPTION = 'Invalid body field or malformed projectId.';
const PROJECT_NOT_FOUND_DESCRIPTION = 'No project with that id.';

@ApiTags('Projects')
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a project',
    description: 'Creates a project without activities. statusDate is required (D-004).',
  })
  @ApiCreatedResponse({ type: ProjectResponseDto, description: 'Project created.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: 'Invalid or unknown body field.',
  })
  create(@Body() project: CreateProjectDto): Promise<ProjectResponseDto> {
    return this.projectsService.create(project);
  }

  @Get()
  @ApiOperation({
    summary: 'List projects',
    description:
      'Lists every project, newest first, with its activity count and without indicators.',
  })
  @ApiOkResponse({ type: [ProjectSummaryDto], description: 'Projects, newest first.' })
  findAll(): Promise<ProjectSummaryDto[]> {
    return this.projectsService.findAll();
  }

  @Get(`:${PROJECT_ID_PARAM}`)
  @ApiOperation({
    summary: 'Get a project',
    description:
      'Returns the project with the inputs of its activities. Indicators are not included.',
  })
  @ApiParam({ name: PROJECT_ID_PARAM, description: PROJECT_ID_DESCRIPTION })
  @ApiOkResponse({ type: ProjectResponseDto, description: 'The project.' })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto, description: 'Malformed projectId.' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: PROJECT_NOT_FOUND_DESCRIPTION })
  findOne(
    @Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string,
  ): Promise<ProjectResponseDto> {
    return this.projectsService.findOne(projectId);
  }

  @Patch(`:${PROJECT_ID_PARAM}`)
  @ApiOperation({
    summary: 'Update a project',
    description:
      'Changes only the fields sent. Activities are managed through their own endpoints.',
  })
  @ApiParam({ name: PROJECT_ID_PARAM, description: PROJECT_ID_DESCRIPTION })
  @ApiOkResponse({ type: ProjectResponseDto, description: 'The updated project.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: INVALID_PROJECT_DESCRIPTION,
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: PROJECT_NOT_FOUND_DESCRIPTION })
  update(
    @Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string,
    @Body() changes: UpdateProjectDto,
  ): Promise<ProjectResponseDto> {
    return this.projectsService.update(projectId, changes);
  }

  @Delete(`:${PROJECT_ID_PARAM}`)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a project',
    description: 'Deletes the project together with its embedded activities (D-003).',
  })
  @ApiParam({ name: PROJECT_ID_PARAM, description: PROJECT_ID_DESCRIPTION })
  @ApiNoContentResponse({ description: 'Project deleted.' })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto, description: 'Malformed projectId.' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: PROJECT_NOT_FOUND_DESCRIPTION })
  remove(@Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string): Promise<void> {
    return this.projectsService.remove(projectId);
  }
}
