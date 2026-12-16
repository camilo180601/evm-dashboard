import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto, ValidationErrorResponseDto } from '../common/error-response.dto';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';
import { PROJECT_ID_DESCRIPTION, PROJECT_ID_PARAM } from '../projects/projects.controller';
import { ProjectIndicatorsResponseDto } from './dto/project-indicators-response.dto';
import { IndicatorsService } from './indicators.service';

@ApiTags('Indicators')
@Controller(`projects/:${PROJECT_ID_PARAM}/indicators`)
export class IndicatorsController {
  constructor(private readonly indicatorsService: IndicatorsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get the EVM indicators of a project',
    description:
      'Calculates PV, EV, CV, SV, CPI, SPI, EAC and VAC per activity and consolidated for the ' +
      'project, on every read (D-010). The calculation is done by evm-service. An indicator that ' +
      'cannot be calculated is null, with a status and a reason (D-006).',
  })
  @ApiParam({ name: PROJECT_ID_PARAM, description: PROJECT_ID_DESCRIPTION })
  @ApiOkResponse({ type: ProjectIndicatorsResponseDto, description: 'The indicators.' })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto, description: 'Malformed projectId.' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'No project with that id.' })
  @ApiInternalServerErrorResponse({
    type: ErrorResponseDto,
    description: 'evm-service rejected the request or answered outside the contract (D-021).',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'evm-service did not respond, timed out or failed. Projects stay available.',
  })
  findByProject(
    @Param(PROJECT_ID_PARAM, ParseObjectIdPipe) projectId: string,
  ): Promise<ProjectIndicatorsResponseDto> {
    return this.indicatorsService.findByProject(projectId);
  }
}
