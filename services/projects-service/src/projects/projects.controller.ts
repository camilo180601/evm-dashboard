import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiMalformedIdResponse, ApiUnexpectedErrorResponse } from '../common/api-error-responses';
import { ErrorResponseDto, ValidationErrorResponseDto } from '../common/error-response.dto';
import { ApiProjectIdParam, ProjectIdParam, PROJECT_ID_PARAM } from '../common/route-params';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectResponseDto, ProjectSummaryDto } from './dto/project-response.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectsService } from './projects.service';

const MALFORMED_PROJECT_ID_DESCRIPTION = 'Malformed projectId.';
const PROJECT_NOT_FOUND_DESCRIPTION = 'No project with that id.';

@ApiTags('Projects')
@ApiUnexpectedErrorResponse()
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
  @ApiProjectIdParam()
  @ApiOkResponse({ type: ProjectResponseDto, description: 'The project.' })
  @ApiMalformedIdResponse(MALFORMED_PROJECT_ID_DESCRIPTION)
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: PROJECT_NOT_FOUND_DESCRIPTION })
  findOne(@ProjectIdParam() projectId: string): Promise<ProjectResponseDto> {
    return this.projectsService.findOne(projectId);
  }

  @Patch(`:${PROJECT_ID_PARAM}`)
  @ApiOperation({
    summary: 'Update a project',
    description:
      'Changes only the fields sent. Activities are managed through their own endpoints.',
  })
  @ApiProjectIdParam()
  @ApiOkResponse({ type: ProjectResponseDto, description: 'The updated project.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: 'Invalid or unknown body field, or malformed projectId.',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: PROJECT_NOT_FOUND_DESCRIPTION })
  update(
    @ProjectIdParam() projectId: string,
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
  @ApiProjectIdParam()
  @ApiNoContentResponse({ description: 'Project deleted.' })
  @ApiMalformedIdResponse(MALFORMED_PROJECT_ID_DESCRIPTION)
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: PROJECT_NOT_FOUND_DESCRIPTION })
  remove(@ProjectIdParam() projectId: string): Promise<void> {
    return this.projectsService.remove(projectId);
  }
}
