import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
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
import { ActivityResponseDto } from '../projects/dto/project-response.dto';
import { PROJECT_ID_DESCRIPTION, PROJECT_ID_PARAM } from '../projects/projects.controller';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

const ACTIVITY_ID_PARAM = 'activityId';
const ACTIVITY_ID_DESCRIPTION = 'Activity id (24-character hexadecimal ObjectId)';
const INVALID_ACTIVITY_DESCRIPTION =
  'Invalid or unknown body field (D-005), or malformed projectId or activityId.';
const ACTIVITY_NOT_FOUND_DESCRIPTION =
  'No project with that id, or no activity with that id in it.';

@ApiTags('Activities')
@ApiParam({ name: PROJECT_ID_PARAM, description: PROJECT_ID_DESCRIPTION })
@Controller(`projects/:${PROJECT_ID_PARAM}/activities`)
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Post()
  @ApiOperation({
    summary: 'Add an activity to a project',
    description:
      'Adds an activity with its EVM inputs. BAC must be greater than 0, percentages go from 0 ' +
      'to 100 and AC must be 0 or more (D-005).',
  })
  @ApiCreatedResponse({ type: ActivityResponseDto, description: 'Activity created.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: 'Invalid or unknown body field (D-005), or malformed projectId.',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'No project with that id.' })
  create(
    @Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string,
    @Body() activity: CreateActivityDto,
  ): Promise<ActivityResponseDto> {
    return this.activitiesService.create(projectId, activity);
  }

  @Patch(`:${ACTIVITY_ID_PARAM}`)
  @ApiOperation({
    summary: 'Update an activity',
    description: 'Changes only the fields sent, with the same rules as when creating it.',
  })
  @ApiParam({ name: ACTIVITY_ID_PARAM, description: ACTIVITY_ID_DESCRIPTION })
  @ApiOkResponse({ type: ActivityResponseDto, description: 'The updated activity.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: INVALID_ACTIVITY_DESCRIPTION,
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: ACTIVITY_NOT_FOUND_DESCRIPTION })
  update(
    @Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string,
    @Param(ACTIVITY_ID_PARAM, ParseObjectIdPipe) activityId: string,
    @Body() changes: UpdateActivityDto,
  ): Promise<ActivityResponseDto> {
    return this.activitiesService.update(projectId, activityId, changes);
  }

  @Delete(`:${ACTIVITY_ID_PARAM}`)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an activity',
    description: 'Removes the activity from its project.',
  })
  @ApiParam({ name: ACTIVITY_ID_PARAM, description: ACTIVITY_ID_DESCRIPTION })
  @ApiNoContentResponse({ description: 'Activity deleted.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: 'Malformed projectId or activityId.',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: ACTIVITY_NOT_FOUND_DESCRIPTION })
  remove(
    @Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string,
    @Param(ACTIVITY_ID_PARAM, ParseObjectIdPipe) activityId: string,
  ): Promise<void> {
    return this.activitiesService.remove(projectId, activityId);
  }
}
