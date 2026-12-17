import { Param } from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';
import { ParseObjectIdPipe } from './parse-object-id.pipe';

/** The ids in the routes: each one is read, checked (D-020) and documented in a single place. */
export const PROJECT_ID_PARAM = 'projectId';
export const ACTIVITY_ID_PARAM = 'activityId';

const PROJECT_ID_DESCRIPTION = 'Project id (24-character hexadecimal ObjectId)';
const ACTIVITY_ID_DESCRIPTION = 'Activity id (24-character hexadecimal ObjectId)';

export function ProjectIdParam(): ParameterDecorator {
  return Param(PROJECT_ID_PARAM, ParseObjectIdPipe);
}

export function ActivityIdParam(): ParameterDecorator {
  return Param(ACTIVITY_ID_PARAM, ParseObjectIdPipe);
}

export function ApiProjectIdParam(): MethodDecorator & ClassDecorator {
  return ApiParam({ name: PROJECT_ID_PARAM, description: PROJECT_ID_DESCRIPTION });
}

export function ApiActivityIdParam(): MethodDecorator & ClassDecorator {
  return ApiParam({ name: ACTIVITY_ID_PARAM, description: ACTIVITY_ID_DESCRIPTION });
}
