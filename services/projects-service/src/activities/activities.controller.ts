import { Body, Controller, Delete, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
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
import {
  ACTIVITY_ID_PARAM,
  ActivityIdParam,
  ApiActivityIdParam,
  ApiProjectIdParam,
  PROJECT_ID_PARAM,
  ProjectIdParam,
} from '../common/route-params';
import { ActivityResponseDto } from '../projects/dto/project-response.dto';
import { ActivitiesService } from './activities.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

const ACTIVITY_NOT_FOUND_DESCRIPTION =
  'No project with that id, or no activity with that id in it.';

@ApiTags('Activities')
@ApiProjectIdParam()
@ApiUnexpectedErrorResponse()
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
    @ProjectIdParam() projectId: string,
    @Body() activity: CreateActivityDto,
  ): Promise<ActivityResponseDto> {
    return this.activitiesService.create(projectId, activity);
  }

  @Patch(`:${ACTIVITY_ID_PARAM}`)
  @ApiOperation({
    summary: 'Update an activity',
    description: 'Changes only the fields sent, with the same rules as when creating it.',
  })
  @ApiActivityIdParam()
  @ApiOkResponse({ type: ActivityResponseDto, description: 'The updated activity.' })
  @ApiBadRequestResponse({
    type: ValidationErrorResponseDto,
    description: 'Invalid or unknown body field (D-005), or malformed projectId or activityId.',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: ACTIVITY_NOT_FOUND_DESCRIPTION })
  update(
    @ProjectIdParam() projectId: string,
    @ActivityIdParam() activityId: string,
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
  @ApiActivityIdParam()
  @ApiNoContentResponse({ description: 'Activity deleted.' })
  @ApiMalformedIdResponse('Malformed projectId or activityId.')
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: ACTIVITY_NOT_FOUND_DESCRIPTION })
  remove(
    @ProjectIdParam() projectId: string,
    @ActivityIdParam() activityId: string,
  ): Promise<void> {
    return this.activitiesService.remove(projectId, activityId);
  }
}
